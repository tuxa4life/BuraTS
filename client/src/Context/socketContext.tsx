import { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import type { ChatMessage, Game, GameOver, Notice, Room, User } from '../types'
import { useNavigate } from 'react-router-dom'
import { SERVER_URL } from '../api'
import { clearStoredUser, loadStoredUser } from '../utils/storage'
import {
    ActionsContext, ChatContext, ConnectedContext, RoomsContext, TableContext,
    type Announcement, type SocketActions,
} from './useSockets'
import { useToast } from './useToast'
import { createPresenter, type TableView } from '../game/presenter'
import { cueNotice } from '../game/cues'
import { isBura, leadCount } from '../game/rules'
import { sfx } from '../audio/sfx'
import { gamePath, lobbyPath } from '../utils/paths'

const socket = io(SERVER_URL, { reconnectionDelayMax: 2000 })

// Deadlines arrive in server time. Phones can be minutes off, so shift them to
// the clock of this device.
const toLocalTime = (game: Game): Game => {
    const shift = game.now === undefined ? 0 : Date.now() - game.now
    const local = (time: number | null | undefined) => (time ? time + shift : undefined)
    return { ...game, pauseEndsAt: local(game.pauseEndsAt), turnEndsAt: local(game.turnEndsAt) }
}

const mySeat = (game: Game): number => {
    const id = loadStoredUser()?.id
    return game.players.findIndex((p) => p.id === id)
}

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
    // Whether the socket currently has a live connection to the server. The
    // app gates all routes on this — the Render-hosted server cold-starts, so
    // the first connection can take a while.
    const [connected, setConnected] = useState(socket.connected)

    const [rooms, setRooms] = useState<Room[]>([])
    const [view, setView] = useState<TableView | null>(null)
    const [announcement, setAnnouncement] = useState<Announcement | null>(null)
    const [gameOver, setGameOver] = useState<GameOver | null>(null)
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

    const [presenter] = useState(() => createPresenter(setView, mySeat))

    // Whether this socket has sent its session token.
    const registeredRef = useRef(false)

    // Last room this client joined, so we can auto-rejoin on a reconnect and
    // let the server clear our disconnected flag / resume a paused game.
    const joinedRoomRef = useRef<string | null>(null)

    const { showToast } = useToast()

    // navigate() changes identity on every route change. Read it through a ref
    // so the socket listeners are attached once, not once per page.
    const navigate = useNavigate()
    const navigateRef = useRef(navigate)
    useEffect(() => {
        navigateRef.current = navigate
    }, [navigate])

    const actions = useMemo<SocketActions>(() => {
        const register = (user: User) => {
            socket.emit('authenticate', user.token)
            registeredRef.current = true
        }

        const forgetRoom = () => {
            joinedRoomRef.current = null
            presenter.clear()
            setAnnouncement(null)
            setChatMessages([])
        }

        // mode is forwarded to the server: 'step-away' (default) keeps your seat
        // in a started game so you can rejoin; 'quit' ends it for everyone.
        const leaveRoom = (mode?: 'step-away' | 'quit') => {
            socket.emit('leave-room', mode)
            forgetRoom()
        }

        return {
            getRooms: () => socket.emit('get-room-list'),
            registerOnSockets: register,

            sendChat: (text) => {
                const trimmed = text.trim()
                if (trimmed) socket.emit('chat-message', trimmed)
            },

            // `create` is true only for the deliberate "create a room" action;
            // joining or rejoining passes false so the server never resurrects a
            // room that has since been torn down.
            joinRoom: (roomID, create = false) => {
                const user = loadStoredUser()
                if (!user) {
                    showToast('toast.signInRequired')
                    return
                }
                if (!registeredRef.current) register(user)

                // Entering a different room: the previous chat does not belong there.
                if (joinedRoomRef.current !== roomID) setChatMessages([])

                joinedRoomRef.current = roomID
                socket.emit('join-room', roomID, create)
            },
            leaveRoom,

            triggerStart: () => socket.emit('start-triggered'),
            setTeam: (team) => socket.emit('set-team', team),

            // Client-side checks are UX only (instant feedback) — the server runs
            // the same rules authoritatively and rejects anything invalid.
            playHand: (hand) => {
                const game = presenter.latest()
                if (!game || hand.length === 0) return

                // Five trumps are exempt from the lead/follow shape rules.
                if (!isBura(hand, game.trump)) {
                    const lead = leadCount(game)
                    if (lead > 0 && hand.length !== lead) {
                        sfx('refuse')
                        showToast('toast.sameCardCount')
                        return
                    }
                    if (lead === 0 && hand.some((c) => c.suite !== hand[0]!.suite)) {
                        sfx('refuse')
                        showToast('toast.sameSuit')
                        return
                    }
                }
                socket.emit('hand-played', hand)
            },
            offerDavi: () => socket.emit('davi-offer'),
            respondDavi: (action) => socket.emit('davi-respond', action),

            dismissGameOver: () => {
                setGameOver(null)
                leaveRoom()
                navigateRef.current('/')
            },
            rematch: () => {
                const roomID = joinedRoomRef.current ?? presenter.latest()?.id
                setGameOver(null)
                navigateRef.current(roomID ? lobbyPath(roomID) : '/')
            },
        }
    }, [presenter, showToast])

    useEffect(() => {
        const handleConnect = () => {
            setConnected(true)

            const user = loadStoredUser()
            if (user) {
                actions.registerOnSockets(user)
                // Auto-rejoin only — never (re)create the room from here.
                if (joinedRoomRef.current) socket.emit('join-room', joinedRoomRef.current, false)
            }
        }

        // The room is gone (aborted, or it was full): drop everything tied to it
        // and go back to the menu.
        const backToMenu = () => {
            joinedRoomRef.current = null
            presenter.clear()
            setAnnouncement(null)
            setChatMessages([])
            navigateRef.current('/')
        }

        let announcementID = 0
        const listeners: Record<string, (...args: never[]) => void> = {
            connect: handleConnect,
            disconnect: () => {
                registeredRef.current = false
                setConnected(false)
            },
            // The session expired or was signed by another server: sign in again.
            'auth-invalid': () => {
                clearStoredUser()
                window.location.reload()
            },
            'seated-elsewhere': (roomID: string) => {
                backToMenu()
                showToast('toast.seatedElsewhere', { table: roomID })
            },
            'room-gone': () => {
                backToMenu()
                showToast('toast.roomGone')
            },
            'room-full': () => {
                backToMenu()
                showToast('toast.roomFull')
            },
            'game-aborted': () => {
                backToMenu()
                showToast('toast.gameEnded')
            },
            'room-list': (list: Room[]) => setRooms(list),
            'game-data': (game: Game) => presenter.push(toLocalTime(game)),
            'start-game': (roomID: string) => {
                setGameOver(null)
                navigateRef.current(gamePath(roomID))
            },
            message: (text: string, notice?: Notice) => {
                setAnnouncement(text ? { id: ++announcementID, text, notice } : null)
                const game = presenter.latest()
                if (text && notice && game) cueNotice(notice, mySeat(game))
            },
            // Cap the buffer so a long session can't grow it unbounded.
            'chat-message': (message: ChatMessage) => {
                setChatMessages((prev) => [...prev, message].slice(-200))
                if (message.senderId !== loadStoredUser()?.id) sfx('chat')
            },
            // Keep joinedRoomRef so 'Rematch' can navigate back to this room's lobby.
            'game-over': (result: GameOver) => {
                setAnnouncement(null)
                setGameOver(result)
                const game = presenter.latest()
                if (game && result.winner !== undefined) sfx(result.winner === mySeat(game) % 2 ? 'gameWon' : 'gameLost')
            },
        }

        for (const [event, listener] of Object.entries(listeners)) socket.on(event, listener as () => void)
        // The socket is created at module load and may already have connected
        // before this effect runs (fast/warm connections), firing 'connect' with
        // no listener attached. Reconcile against the live state so the app isn't
        // stuck on the loading gate forever.
        if (socket.connected) handleConnect()

        return () => {
            for (const [event, listener] of Object.entries(listeners)) socket.off(event, listener as () => void)
        }
    }, [actions, presenter, showToast])

    const table = useMemo(() => ({ view, announcement, gameOver }), [view, announcement, gameOver])

    return (
        <ActionsContext.Provider value={actions}>
            <ConnectedContext.Provider value={connected}>
                <RoomsContext.Provider value={rooms}>
                    <TableContext.Provider value={table}>
                        <ChatContext.Provider value={chatMessages}>{children}</ChatContext.Provider>
                    </TableContext.Provider>
                </RoomsContext.Provider>
            </ConnectedContext.Provider>
        </ActionsContext.Provider>
    )
}
