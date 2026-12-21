import { createContext, useContext } from 'react'
import type { TableView } from '../game/presenter'
import type { Card, ChatMessage, GameOver, Notice, Room, User } from '../types'

// The socket's data is split by how often it changes and who reads it, so a
// chat message or a menu update does not re-render the card table. Actions
// never change identity and are safe in dependency arrays.
export interface SocketActions {
    sendChat(text: string): void
    getRooms(): void
    registerOnSockets(user: User): void
    joinRoom(roomID: string, create?: boolean): void
    leaveRoom(mode?: 'step-away' | 'quit'): void
    triggerStart(): void
    setTeam(team: number): void
    playHand(hand: Card[]): void
    offerDavi(): void
    respondDavi(action: 'accept' | 'decline' | 'challenge'): void
    dismissGameOver(): void
    rematch(): void
}

// Something the server announced: structured when it can be, prose otherwise.
export type Announcement = { id: number, text: string, notice: Notice | undefined }

export interface TableState {
    view: TableView | null
    announcement: Announcement | null
    gameOver: GameOver | null
}

export const ActionsContext = createContext<SocketActions | undefined>(undefined)
export const ConnectedContext = createContext(false)
export const RoomsContext = createContext<Room[]>([])
export const TableContext = createContext<TableState>({ view: null, announcement: null, gameOver: null })
export const ChatContext = createContext<ChatMessage[]>([])

export const useSocketActions = (): SocketActions => {
    const context = useContext(ActionsContext)
    if (!context) throw new Error('useSocketActions must be used within a SocketProvider')
    return context
}

export const useConnected = (): boolean => useContext(ConnectedContext)
export const useRooms = (): Room[] => useContext(RoomsContext)
export const useTable = (): TableState => useContext(TableContext)
export const useChatMessages = (): ChatMessage[] => useContext(ChatContext)
