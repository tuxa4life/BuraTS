import cors from 'cors'
import express from 'express'
import fs from 'fs'
import http from 'http'
import path from 'path'
import { Server, Socket } from 'socket.io'
import { cleanName, createAuth } from './src/auth.js'
import { autoPlay } from './src/autoplay.js'
import { config } from './src/config.js'
import { logOutputs, rl } from './src/logs.js'
import { getWinningTeam, handlePlayedHand, resolveTrick, handleRoundOver, handleBura, isBura, offerDavi, respondDavi, resetRoomToLobby, startGame, startRound, validatePlay, applyPlay, trickRevealMs, winnerMessage } from './src/game.js'
import { createStore } from './src/store.js'
import type { Card, Notice, Room } from './types.js'
import { createRegistry, getRooms, leaveRoom, playerJoin, viewFor } from './src/rooms.js'

const store = createStore(config.dataDir)
const auth = createAuth(store.secret(), config.googleClientId)

const app = express()
app.use(cors())
app.use(express.json({ limit: '10kb' }))

app.get('/health', (_req, res) => {
    res.json({ ok: true })
})

app.get('/api/config', (_req, res) => {
    res.json({ googleClientId: config.googleClientId, allowGuests: config.allowGuests })
})

app.post('/api/auth/guest', (req, res) => {
    const name = cleanName(req.body?.name)
    if (!config.allowGuests) res.status(403).json({ error: 'Guests are not allowed' })
    else if (!name) res.status(400).json({ error: 'A name is required' })
    else res.json(auth.guest(name))
})

app.post('/api/auth/google', async (req, res) => {
    const credential = req.body?.credential
    if (!config.googleClientId || typeof credential !== 'string') {
        res.status(400).json({ error: 'Google sign-in is not available' })
        return
    }
    try {
        res.json(await auth.fromGoogle(credential))
    } catch (error) {
        console.log('Google sign-in refused:', error instanceof Error ? error.message : error)
        res.status(401).json({ error: 'Google did not confirm this sign-in' })
    }
})

// The built client, when there is one. File names under /assets change with
// their content, so those may be cached forever and everything else may not.
const clientDir = path.resolve(config.clientDir)
if (fs.existsSync(path.join(clientDir, 'index.html'))) {
    app.use('/assets', express.static(path.join(clientDir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(clientDir))
    app.get(/^\/(?!api\/|socket\.io\/)/, (_req, res) => {
        res.sendFile(path.join(clientDir, 'index.html'))
    })
}

const server = http.createServer(app)
// A phone that loses signal says nothing, so it is noticed by a missing answer
// to a ping: 16 seconds at worst with these values.
const io = new Server(server, { cors: { origin: '*' }, pingInterval: 8000, pingTimeout: 8000, maxHttpBufferSize: 50_000 })

const rooms = createRegistry()

// Socket.IO channel for clients sitting on the menu, so the room list is not
// pushed to people in the middle of a game. The space keeps it from ever
// colliding with a player-chosen room ID, which cannot contain whitespace.
const MENU_CHANNEL = '# menu'

const broadcastRooms = () => io.to(MENU_CHANNEL).emit('room-list', getRooms(rooms))

// Sends every connected socket in the room its own redacted view of the game
// (own hand only, counts for everything hidden — see viewFor). The full Room
// object must never be emitted: it contains all hands and the deck order.
// Sends synchronously, so callers must finish mutating the room first.
const emitGameData = (roomID: string) => {
    const room = rooms[roomID]
    const members = io.sockets.adapter.rooms.get(roomID)
    if (!room || !members) return
    for (const socketID of members) {
        const member = io.sockets.sockets.get(socketID)
        member?.emit('game-data', viewFor(room, member.data.id))
    }
}

// Announces an event to the table: English prose for older clients, plus the
// same event as data for clients that word it themselves. With `clearAfterMs`
// the text is withdrawn again, but only if nothing newer replaced it since.
const announcements = new WeakMap<Room, number>()
const announce = (roomID: string, room: Room, text: string, notice?: Notice, clearAfterMs?: number) => {
    const id = (announcements.get(room) ?? 0) + 1
    announcements.set(room, id)
    io.to(roomID).emit('message', text, notice)
    if (clearAfterMs === undefined) return
    setTimeout(() => {
        if (rooms[roomID] === room && announcements.get(room) === id) io.to(roomID).emit('message', '')
    }, clearAfterMs)
}

// Runs `fn` later, unless the room was torn down (and possibly recreated under
// the same ID) in the meantime. An exception must never take the server down.
const later = (roomID: string, room: Room, ms: number, fn: () => void) => setTimeout(() => {
    if (rooms[roomID] !== room) return
    try {
        fn()
    } catch (error) {
        console.error(`Timer failed in room "${roomID}":`, error)
    }
}, ms)

// A started game always waits for exactly one thing, and which one follows from
// its state alone. That is what lets a game continue after a server restart.
const gameTimers = new WeakMap<Room, NodeJS.Timeout>()
const schedule = (roomID: string, room: Room) => {
    clearTimeout(gameTimers.get(room))
    room.turnEndsAt = undefined
    if (!room.started) return

    const wait = (ms: number, fn: () => void) => gameTimers.set(room, later(roomID, room, ms, fn))

    if (room.paused) {
        wait(Math.max(0, (room.pauseEndsAt ?? 0) - Date.now()), () => abortGame(roomID))
    } else if (room.roundOver) {
        wait(3000, () => finishRound(roomID, room))
    } else if (room.players.every((p) => p.played.length !== 0)) {
        wait(trickRevealMs(room.players[0]!.played.length), () => finishTrick(roomID, room))
    } else if (config.turnMs > 0) {
        const seat = room.davi.pending ? room.davi.to : room.turn
        const idle = room.idle.includes(room.players[seat ?? -1]?.id ?? '')
        const ms = idle ? Math.min(config.idleTurnMs, config.turnMs) : config.turnMs
        room.turnEndsAt = Date.now() + ms
        wait(ms, () => actForIdlePlayer(roomID, room))
    }
}

// Call after every change to a room: restarts the clock for what the game now
// waits for, sends everyone their view and saves.
const commit = (roomID: string) => {
    const room = rooms[roomID]
    if (room) schedule(roomID, room)
    emitGameData(roomID)
    store.save(rooms)
}

// Whether the user has another live connection at this table, e.g. a second tab
// or the new socket of a phone whose old one has not timed out yet.
const isStillHere = (roomID: string, userId: string, except: Socket): boolean => {
    for (const other of io.sockets.sockets.values()) {
        if (other.id !== except.id && other.data.id === userId && other.data.roomID === roomID) return true
    }
    return false
}

const removeFromLobby = (roomID: string, userId: string) => {
    const room = rooms[roomID]
    if (!room || room.started) return
    room.players = room.players.filter((p) => p.id !== userId)
    room.disconnected = room.disconnected.filter((id) => id !== userId)
    if (room.players.length === 0) delete rooms[roomID]
    commit(roomID)
    broadcastRooms()
}

// Keeps a lobby seat (and with it the host role) for someone who dropped, e.g.
// because their phone switched apps to send the invite link.
const lobbyTimers = new Map<string, NodeJS.Timeout>()
const holdLobbySeat = (roomID: string, room: Room, userId: string) => {
    const key = `${roomID} ${userId}`
    clearTimeout(lobbyTimers.get(key))
    lobbyTimers.set(key, later(roomID, room, config.lobbyMs, () => {
        lobbyTimers.delete(key)
        if (room.disconnected.includes(userId)) removeFromLobby(roomID, userId)
    }))
}

// Marks a player as away. Their seat is kept: a game pauses until they return,
// a lobby just waits. Each new absence restarts the countdown, so nobody is
// left with the few seconds that remained of somebody else's.
const markAway = (roomID: string, userId: string) => {
    const room = rooms[roomID]
    if (!room || !room.players.some((p) => p.id === userId)) return

    if (!room.disconnected.includes(userId)) room.disconnected.push(userId)
    if (room.started) {
        room.paused = true
        room.pauseEndsAt = Date.now() + config.pauseMs
        console.log(`Pausing game in room "${roomID}" — waiting for ${room.disconnected.length} player(s)`)
    } else {
        holdLobbySeat(roomID, room, userId)
    }
    commit(roomID)
}

// This connection is no longer at its table (closed, or signed in as someone else).
const detach = (socket: Socket) => {
    const { id, roomID } = socket.data
    socket.data.roomID = undefined
    if (!id || !roomID) return
    socket.leave(roomID)
    if (!isStillHere(roomID, id, socket)) markAway(roomID, id)
}

const abortGame = (roomID: string, reason = 'reconnect window expired') => {
    const room = rooms[roomID]
    if (!room) return

    console.log(`Aborting game in room "${roomID}" (${reason})`)
    io.to(roomID).emit('game-aborted')
    io.in(roomID).socketsLeave(roomID)
    clearTimeout(gameTimers.get(room))
    delete rooms[roomID]
    store.save(rooms)
    broadcastRooms()
}

const endGame = (roomID: string, message: string) => {
    const room = rooms[roomID]
    if (!room) return

    console.log(`Game over in room "${roomID}": ${message}`)

    // Final team scores (teammates share the same total). Captured before reset.
    const teams = [
        { names: [room.players[0]?.username, room.players[2]?.username], points: room.players[0]?.points ?? 0 },
        { names: [room.players[1]?.username, room.players[3]?.username], points: room.players[1]?.points ?? 0 },
    ]
    const winner = teams[0]!.points >= teams[1]!.points ? 0 : 1
    io.to(roomID).emit('game-over', { message, teams, winner })

    // Keep the room and its players alive in a fresh lobby state so they can
    // rematch; a later start-triggered fully re-initialises the game.
    resetRoomToLobby(room)
    commit(roomID)
    broadcastRooms()
}

const finishRound = (roomID: string, room: Room) => {
    const winner = getWinningTeam(room)
    if (winner !== null) {
        endGame(roomID, winnerMessage(room, winner))
        return
    }
    startRound(room)
    announce(roomID, room, '')
    commit(roomID)
}

const finishTrick = (roomID: string, room: Room) => {
    const { winnerIndex } = resolveTrick(room)
    const roundOver = room.deck.length === 0 && room.players.every((player) => player.hand.length === 0)
    const result = roundOver ? handleRoundOver(room) : null
    commit(roomID)

    if (result) announce(roomID, room, result.message, result.notice)
    else announce(roomID, room, `${room.players[winnerIndex]?.username} takes!`, { key: 'trick', player: winnerIndex }, 2000)
}

// The rules were checked by the caller (see validatePlay).
const playCards = (roomID: string, room: Room, playerIndex: number, hand: Card[]) => {
    // Bura: five trump cards played at once instantly wins the round.
    if (isBura(room, hand)) {
        applyPlay(room.players[playerIndex]!, hand)
        const result = handleBura(room, playerIndex)
        commit(roomID)
        announce(roomID, room, result.message, result.notice)
        return
    }
    handlePlayedHand(hand, room)
    commit(roomID)
}

const answerDavi = (roomID: string, room: Room, playerIndex: number, action: 'accept' | 'decline' | 'challenge') => {
    const result = respondDavi(room, playerIndex, action)
    if (!result) return
    commit(roomID)
    // Declined: the round ends immediately.
    if (result.type !== 'pending') announce(roomID, room, result.message, result.notice)
}

// Time ran out: decline the offer or play the cheapest cards, so one absent
// mind cannot hold up the other three.
const actForIdlePlayer = (roomID: string, room: Room) => {
    const seat = (room.davi.pending ? room.davi.to : room.turn) ?? -1
    const player = room.players[seat]
    if (!player) return
    console.log(`${player.username} ran out of time in room "${roomID}"`)
    if (!room.idle.includes(player.id)) room.idle.push(player.id)

    if (room.davi.pending) answerDavi(roomID, room, seat, 'decline')
    else playCards(roomID, room, seat, autoPlay(room))
}

io.on('connection', (socket: Socket) => {
    console.log(`> Client Connected: ${socket.id.slice(0, 6)}`)

    // Nothing a client sends may crash the server or flood it: exceptions are
    // caught here, and past 20 events at once only 10 a second get through.
    let budget = 20
    let budgetAt = Date.now()
    const on = <Args extends unknown[]>(event: string, handler: (...args: Args) => void) => {
        socket.on(event, (...args: unknown[]) => {
            const now = Date.now()
            budget = Math.min(20, budget + (now - budgetAt) / 100)
            budgetAt = now
            if (budget < 1) return
            budget--
            try {
                handler(...(args as Args))
            } catch (error) {
                console.error(`"${event}" from ${socket.id.slice(0, 6)} failed:`, error)
            }
        })
    }

    // The seat this connection is playing from, if any.
    const mySeat = (): { roomID: string, room: Room, index: number } | null => {
        const roomID = socket.data.roomID
        const room = rooms[roomID]
        const index = room?.players.findIndex((p) => p.id === socket.data.id) ?? -1
        return room && index !== -1 ? { roomID, room, index } : null
    }

    on('authenticate', (token: unknown) => {
        let user = null
        try {
            user = auth.verify(token)
        } catch {
            // Not a token of ours; answered below.
        }
        if (!user) {
            socket.emit('auth-invalid')
            return
        }
        if (socket.data.id && socket.data.id !== user.id) detach(socket)
        socket.data.id = user.id
        socket.data.username = user.username
        socket.data.picture = user.picture
        console.log(`User signed in: ${user.username} (${socket.id.slice(0, 6)})`)
    })

    on('get-room-list', () => {
        socket.join(MENU_CHANNEL)
        socket.emit('room-list', getRooms(rooms))
    })

    // `create` is true only for the deliberate "create room" action. Every other
    // path (joining an existing room, auto-rejoin on reconnect) passes false, so
    // a stale rejoin to a room that was already torn down cannot resurrect it as
    // a ghost lobby.
    on('join-room', (roomID: string, create = false) => {
        if (!socket.data.id) {
            console.log(`Warning: join-room called without user registration for ${socket.id.slice(0, 6)}`)
            return
        }

        // The client sanitises room IDs, but nothing stops a handcrafted emit —
        // enforce the same guarantees here (non-empty, short, no whitespace).
        if (typeof roomID !== 'string' || roomID.length === 0 || roomID.length > 14 || /\s/.test(roomID)) return

        const room = rooms[roomID]
        const alreadyInRoom = !!room && room.players.some((p) => p.id === socket.data.id)

        if (!alreadyInRoom) {
            // Only the deliberate create action makes a room; otherwise this is a
            // stale link or rejoin. Tell the client so it can clear its state.
            if (!room && !create) {
                socket.emit('room-gone')
                return
            }
            if (room && room.players.length >= 4) {
                socket.emit('room-full')
                return
            }

            // One table per player, wherever they connect from. A lobby seat is
            // given up for the new table, a running game has to be left first.
            const elsewhere = Object.keys(rooms).find((id) => rooms[id]!.players.some((p) => p.id === socket.data.id))
            if (elsewhere && rooms[elsewhere]!.started) {
                socket.emit('seated-elsewhere', elsewhere)
                return
            }
            if (elsewhere) {
                socket.leave(elsewhere)
                removeFromLobby(elsewhere, socket.data.id)
            }
        }

        socket.leave(MENU_CHANNEL)

        if (room && alreadyInRoom) {
            console.log(`User ${socket.data.username} already in room ${roomID}`)
            // Reconnecting socket for an existing player: re-attach this socket
            // to the socket.io room so future broadcasts reach it.
            socket.join(roomID)
            socket.data.roomID = roomID

            // Clear this player's away flag and resume the game once every
            // missing player has returned.
            const wasAway = room.disconnected.includes(socket.data.id)
            room.disconnected = room.disconnected.filter((id) => id !== socket.data.id)
            if (room.paused && room.disconnected.length === 0) {
                room.paused = false
                room.pauseEndsAt = undefined
                console.log(`Resuming game in room "${roomID}"`)
            }

            // Only fan out to the whole room when something changed. A second tab
            // just gets its own copy and must not restart anybody's clock.
            if (wasAway) commit(roomID)
            else socket.emit('game-data', viewFor(room, socket.data.id))
            return
        }

        playerJoin(socket, roomID, rooms)
        broadcastRooms()
        commit(roomID)
    })

    on('set-team', (team: number) => {
        const room = rooms[socket.data.roomID]
        if (!room || room.started) return
        if (team !== 0 && team !== 1) return

        const player = room.players.find((p) => p.id === socket.data.id)
        if (!player) return

        player.team = team
        commit(socket.data.roomID)
    })

    on('start-triggered', () => {
        const roomID = socket.data.roomID
        const room = rooms[roomID]
        if (!room) return
        if (room.started) return // a game already in progress must not be reset
        if (room.players.length !== 4 || room.disconnected.length > 0) return
        if (room.players[0]?.id !== socket.data.id) return

        const team0 = room.players.filter((p) => p.team === 0)
        const team1 = room.players.filter((p) => p.team === 1)
        if (team0.length !== 2 || team1.length !== 2) return

        // Seat teams alternately so partners sit across (indices 0 & 2 vs 1 & 3),
        // which is what all the in-game even/odd team logic relies on.
        room.players = [team0[0]!, team1[0]!, team0[1]!, team1[1]!]

        io.to(roomID).emit('start-game', roomID)
        startGame(room)
        commit(roomID)
        broadcastRooms()
    })

    // mode distinguishes the two ways to leave a started game:
    //   'step-away' (default) — keep the seat, pause, allow a rejoin
    //   'quit'                 — forfeit and end the game for all four players
    // In a lobby (not started) both behave the same: the player is removed.
    on('leave-room', (mode?: 'step-away' | 'quit') => {
        const roomID = socket.data.roomID
        const room = rooms[roomID]

        if (room?.started && room.players.some((p) => p.id === socket.data.id)) {
            // Quitting tears the whole game down immediately rather than making
            // the other three wait out the reconnect window for someone who
            // chose to leave for good.
            if (mode === 'quit') {
                abortGame(roomID, `${socket.data.username} quit`)
                return
            }

            // Step away: don't free the seat — the 4-player invariants would
            // break and round bookkeeping would crash on the missing player.
            // Treat it like a disconnect: keep the seat, pause, and let the
            // reconnect window (or the abort timer) decide.
            detach(socket)
            return
        }

        leaveRoom(socket, rooms)
        commit(roomID)
        broadcastRooms()
    })

    socket.on('disconnect', () => {
        console.log(`< Client Disconnected: ${socket.id.slice(0, 6)}`)
        detach(socket)
    })

    on('hand-played', (hand: Card[]) => {
        const seat = mySeat()
        if (!seat) return
        // Reject malformed payloads before any game logic touches them.
        if (!Array.isArray(hand) || hand.some((c) => !c || typeof c.suite !== 'string' || typeof c.value !== 'string')) return
        // Binding rule check: it is this player's turn and the cards are genuinely
        // from their hand (see validatePlay).
        if (!validatePlay(seat.room, seat.index, hand)) return

        seat.room.idle = seat.room.idle.filter((id) => id !== socket.data.id)
        playCards(seat.roomID, seat.room, seat.index, hand)
    })

    on('chat-message', (text: unknown) => {
        const roomID = mySeat()?.roomID
        if (!roomID || typeof text !== 'string') return

        const trimmed = text.trim().slice(0, 500)
        if (!trimmed) return

        const message = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            senderId: socket.data.id,
            username: socket.data.username,
            picture: socket.data.picture,
            text: trimmed,
            at: Date.now(),
        }
        io.to(roomID).emit('chat-message', message)
    })

    on('davi-offer', () => {
        const seat = mySeat()
        if (!seat || !offerDavi(seat.room, seat.index)) return
        seat.room.idle = seat.room.idle.filter((id) => id !== socket.data.id)
        commit(seat.roomID)
    })

    on('davi-respond', (action: 'accept' | 'decline' | 'challenge') => {
        const seat = mySeat()
        if (!seat || !seat.room.davi.pending || seat.room.davi.to !== seat.index) return
        seat.room.idle = seat.room.idle.filter((id) => id !== socket.data.id)
        answerDavi(seat.roomID, seat.room, seat.index, action)
    })
})

// Bring back the rooms of the previous run. Nobody is connected yet, so everyone
// counts as away: open pages reconnect by themselves and the games resume.
for (const room of store.load()) {
    rooms[room.id] = { ...room, disconnected: room.players.map((p) => p.id), idle: [] }
    const restored = rooms[room.id]!
    if (restored.started) {
        restored.paused = true
        restored.pauseEndsAt = Date.now() + config.pauseMs
        schedule(room.id, restored)
    } else {
        for (const { id } of restored.players) holdLobbySeat(room.id, restored, id)
    }
}

server.listen(config.port, () => {
    console.log(`Server is running on port: ${config.port} (${Object.keys(rooms).length} rooms restored)`)
    console.log('Type "help" for available commands\n')
})

// Runs on every way out, including the console's "exit" and a container stop.
process.on('exit', () => store.saveNow(rooms))
process.on('SIGTERM', () => process.exit(0))
process.on('SIGINT', () => process.exit(0))
rl.on('SIGINT', () => process.exit(0))

rl.prompt()
rl.on('line', (input: string) => {
    logOutputs(input.trim().toLowerCase(), io, rooms)
    rl.prompt()
})
