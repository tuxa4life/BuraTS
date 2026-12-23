import { spawn, type ChildProcess } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { io, type Socket } from 'socket.io-client'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { GameView } from '../types.js'

// Runs the real server with short timeouts and talks to it like browsers do:
// dropped connections, forged identities, idle players and restarts.
const startServer = async (port: number, dir: string, env: Record<string, string> = {}) => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'index.ts'], {
        env: { ...process.env, PORT: String(port), DATA_DIR: dir, ALLOW_GUESTS: 'true', PAUSE_SECONDS: '2', LOBBY_SECONDS: '1.5', TURN_SECONDS: '0', ...env },
    })
    await new Promise<void>((resolve, reject) => {
        child.stdout.on('data', (data) => String(data).includes('running on port') && resolve())
        child.on('exit', () => reject(new Error('The server did not start')))
    })
    return child
}
const stop = (child: ChildProcess) => new Promise((resolve) => {
    child.once('exit', resolve)
    child.kill()
})

type User = { id: string, token: string }
type Client = Socket & { game?: GameView, seen: string[], rooms?: { id: string, players: { id: string }[] }[] }
const clients: Client[] = []

const until = async (check: () => unknown, ms = 5000) => {
    const end = Date.now() + ms
    while (!check()) {
        if (Date.now() > end) throw new Error(`Timed out waiting for ${check}`)
        await new Promise((resolve) => setTimeout(resolve, 15))
    }
}
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const guest = async (port: number, name: string): Promise<User> =>
    (await fetch(`http://localhost:${port}/api/auth/guest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })).json()

const connect = async (port: number, token?: string): Promise<Client> => {
    const socket = io(`http://localhost:${port}`, { forceNew: true, reconnection: false }) as Client
    clients.push(socket)
    socket.seen = []
    socket.on('game-data', (game) => (socket.game = game))
    socket.on('room-list', (list) => (socket.rooms = list))
    socket.onAny((event) => socket.seen.push(event))
    await until(() => socket.connected)
    if (token) socket.emit('authenticate', token)
    return socket
}
const join = async (port: number, user: User, room: string, create = false) => {
    const socket = await connect(port, user.token)
    socket.emit('join-room', room, create)
    return socket
}
const seated = async (port: number, room: string) => {
    const users: User[] = [], sockets: Client[] = []
    for (let i = 0; i < 4; i++) {
        users.push(await guest(port, `P${i}`))
        sockets.push(await join(port, users[i]!, room, i === 0))
        await until(() => sockets[i]!.game?.players.length === i + 1)
    }
    return { users, sockets }
}
const started = async (port: number, room: string) => {
    const table = await seated(port, room)
    table.sockets[0]!.emit('start-triggered')
    await until(() => table.sockets.every((s) => s.game?.started))
    return table
}
const handOf = (socket: Client, user: User) => socket.game!.players.find((p) => p.id === user.id)!.hand.map((c) => c.name)

afterAll(() => clients.forEach((socket) => socket.disconnect()))

describe('a running server', () => {
    const port = 5171
    let server: ChildProcess
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bura-'))
    beforeAll(async () => {
        server = await startServer(port, dir)
    }, 20000)
    afterAll(() => stop(server))

    it('gives a dropped player their own seat and hand back', async () => {
        const { users, sockets } = await started(port, 'drop')
        const hand = handOf(sockets[2]!, users[2]!)
        sockets[2]!.disconnect()
        await until(() => sockets[0]!.game!.paused)
        const back = await join(port, users[2]!, 'drop')
        await until(() => back.game && !sockets[0]!.game!.paused)
        expect(handOf(back, users[2]!)).toEqual(hand)
    })

    it('gives every absent player the full waiting time, then ends the game', async () => {
        const { sockets } = await started(port, 'window')
        sockets[1]!.disconnect()
        await until(() => sockets[0]!.game!.paused)
        await pause(1500)
        sockets[2]!.disconnect()
        const from = Date.now()
        await until(() => sockets[0]!.seen.includes('game-aborted'))
        expect(Date.now() - from).toBeGreaterThan(1800)
    })

    it('pauses although the player has another tab on the menu', async () => {
        const { users, sockets } = await started(port, 'tabs')
        const menu = await connect(port, users[1]!.token)
        menu.emit('get-room-list')
        await until(() => menu.rooms)
        sockets[1]!.disconnect()
        await until(() => sockets[0]!.game!.paused)
    })

    it('does not pause while a second tab still sits at the table', async () => {
        const { users, sockets } = await started(port, 'twotabs')
        const second = await join(port, users[1]!, 'twotabs')
        await until(() => second.game)
        sockets[1]!.disconnect()
        await pause(200)
        expect(sockets[0]!.game!.paused).toBe(false)
    })

    it('keeps the table and the host role through a reload in the lobby', async () => {
        const host = await guest(port, 'Host')
        const first = await join(port, host, 'lobby', true)
        await until(() => first.game)
        first.disconnect()
        await pause(200)
        const friend = await join(port, await guest(port, 'Friend'), 'lobby')
        await until(() => friend.game?.disconnected.includes(host.id))
        const back = await join(port, host, 'lobby')
        await until(() => back.game && friend.game!.disconnected.length === 0)
        expect(back.game!.players[0]!.id).toBe(host.id)
    })

    it('frees a lobby seat when its owner stays away', async () => {
        const { users, sockets } = await seated(port, 'gone')
        sockets[0]!.disconnect()
        await until(() => sockets[1]!.game!.players.length === 3)
        expect(sockets[1]!.game!.players[0]!.id).toBe(users[1]!.id)
    })

    it('refuses a second table while a game is running', async () => {
        const { users, sockets } = await started(port, 'one')
        sockets[1]!.disconnect()
        const other = await join(port, users[1]!, 'two', true)
        await until(() => other.seen.includes('seated-elsewhere'))
        expect(other.game).toBeUndefined()
    })

    it('does not let a player ID stand in for a session', async () => {
        const { users } = await started(port, 'forge')
        const [body, signature] = users[1]!.token.split('.')
        const forged = Buffer.from(JSON.stringify({ id: users[1]!.id, username: 'x', picture: '', exp: 9e15 })).toString('base64url')
        for (const token of [users[1]!.id, `${forged}.${signature}`, `${body}.x`, 'a.b', '', undefined, {}]) {
            const thief = await connect(port)
            thief.emit('authenticate', token)
            thief.emit('user-registered', { id: users[1]!.id, username: 'x' })
            thief.emit('join-room', 'forge', false)
            await until(() => thief.seen.includes('auth-invalid'))
            expect(thief.game).toBeUndefined()
        }
    })

    it('survives malformed messages on every event', async () => {
        const { sockets } = await started(port, 'junk')
        const junk = [undefined, null, 1, 'x', [], [null], {}, { toString: 1 }, { length: 5 }, [{ suite: 'x', value: 'y' }]]
        for (const event of ['chat-message', 'hand-played', 'davi-respond', 'davi-offer', 'set-team', 'join-room', 'authenticate', 'get-room-list']) {
            const attacker = await connect(port, undefined)
            for (const value of junk) {
                attacker.emit(event, value)
                sockets[0]!.emit(event, value)
            }
            await pause(20)
        }
        await pause(200)
        expect((await fetch(`http://localhost:${port}/health`)).status).toBe(200)
        expect(server.exitCode).toBeNull()
    })
})

describe('players who do nothing', () => {
    it('are played for, round after round', async () => {
        const server = await startServer(5172, fs.mkdtempSync(path.join(os.tmpdir(), 'bura-')), { TURN_SECONDS: '0.3', IDLE_TURN_SECONDS: '0.05' })
        const { sockets } = await started(5172, 'idle')
        expect(sockets[0]!.game!.turnEndsAt).toBeGreaterThan(sockets[0]!.game!.now)
        await until(() => sockets[0]!.game!.deckCount < 16, 9000)
        sockets[0]!.game!.players.forEach((p) => expect(p.handCount).toBeGreaterThan(3))
        await stop(server)
    }, 25000)
})

describe('a server restart', () => {
    it('keeps sessions, games and lobbies', async () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bura-'))
        let server = await startServer(5173, dir, { PAUSE_SECONDS: '15', LOBBY_SECONDS: '15' })
        const { users, sockets } = await started(5173, 'keep')
        const host = await guest(5173, 'Host')
        const lobby = await join(5173, host, 'keeplobby', true)
        await until(() => lobby.game)
        const hands = users.map((user, i) => handOf(sockets[i]!, user))
        const turn = sockets[0]!.game!.turn!
        const acting = sockets.find((s, i) => s.game!.players[turn]!.id === users[i]!.id)!
        await pause(500)
        await stop(server)

        server = await startServer(5173, dir, { PAUSE_SECONDS: '15', LOBBY_SECONDS: '15' })
        const back = await Promise.all(users.map((user) => join(5173, user, 'keep')))
        await until(() => back.every((s) => s.game && !s.game.paused))
        expect(users.map((user, i) => handOf(back[i]!, user))).toEqual(hands)

        // The game goes on, not just the picture of it.
        const player = back[sockets.indexOf(acting)]!
        player.emit('hand-played', [player.game!.players[turn]!.hand[0]])
        await until(() => player.game!.players[turn]!.played.length === 1)

        const hostBack = await join(5173, host, 'keeplobby')
        await until(() => hostBack.game?.players[0]!.id === host.id)
        await stop(server)
    }, 30000)
})
