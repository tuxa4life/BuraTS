export type User = {
    id: string
    username: string
    picture: string
    token: string      // proves to the server that this is really me
}

// Menu-level room summary (mirrors getRooms in server/src/rooms.ts). `started`
// separates open lobbies from in-progress games; `players` lets the client tell
// which rooms the current user belongs to so it can offer a Rejoin instead of Join.
export type Room = {
    id: string
    playerCount: number
    started: boolean
    players: { id: string; username: string; picture: string }[]
}

// Mirrors the server's wire format (GameView/PlayerView in server/types.ts):
// the server only ever sends this client's own hand and counts for everything
// hidden (other hands, the deck) — keep the two files in sync.
export type Game = {
    id: string,
    players: Player[],
    deckCount: number,
    turn: number | null,
    trump: Card | undefined,
    lastWinner: number
    multiplier: number,
    started: boolean,
    paused: boolean,
    disconnected: string[],
    pauseEndsAt: number | undefined,
    davi: {
        pending: boolean,
        from: number | undefined,
        to: number | undefined,
        level: number
    }
    // Optional because an older server may still be running while this client is
    // already deployed: without them the table just skips the related hints.
    trickWinner?: number   // seat that wins the trick being revealed
    roundOver?: boolean    // round decided, next deal pending
    turnEndsAt?: number    // when the server acts for whoever is on turn
    now?: number           // server clock when this was sent
}

// Mirrors Notice in server/types.ts: what just happened, as data, so it can be
// worded in the player's language. `player` is a seat, `team` is seat % 2.
export type Notice =
    | { key: 'trick', player: number }
    | { key: 'round', team: number, stake: number, tally: [number, number] }
    | { key: 'draw', tally: [number, number] }
    | { key: 'bura', player: number, team: number, stake: number }
    | { key: 'declined', player: number, team: number, stake: number }

export type Player = {
    id: string,
    picture: string,
    username: string,
    team: number,
    hand: Card[],      // full for yourself, [] for everyone else
    handCount: number,
    played: Card[],
    points: number
}

export type GameOverTeam = {
    names: (string | undefined)[]
    points: number
}

export type GameOver = {
    message: string
    teams: GameOverTeam[]
    winner?: number        // index into teams
}

export type ChatMessage = {
    id: string
    senderId: string
    username: string
    picture: string
    text: string
    at: number
}

export type Suite = 'spades' | 'hearts' | 'clubs' | 'diamonds'
export type Card = {
    suite: Suite,
    value: string,
    name: string
}
