// Entities
export type Player = {
    id: string,
    picture: string,
    username: string,
    team: number,
    hand: Card[],
    played: Card[],
    taken: Card[][],
    points: number
}

export type Room = {
    id: string,
    players: Player[],
    deck: Card[],
    turn: number | null,
    trump: Card | undefined,
    lastWinner: number
    multiplier: number
    started: boolean
    paused: boolean
    disconnected: string[]
    pauseEndsAt: number | undefined
    davi: {
        pending: boolean,        // an offer is awaiting a response
        from: number | undefined, // index of the player who offered/raised
        to: number | undefined,   // index of the challenged player who must respond
        level: number            // the offered multiplier level (2..11), 0 when idle
    }
    // Seat that wins the trick now being revealed, undefined while cards are
    // still being played. Lets clients show the winner before the cards go.
    trickWinner: number | undefined
    // The round has been decided and scored, and the next deal is pending.
    // Every play and davi is refused until then (see validatePlay/offerDavi).
    roundOver: boolean
    // When the player to act runs out of time, undefined while nobody is on the clock.
    turnEndsAt: number | undefined
    // Players who let their time run out and have not acted since.
    idle: string[]
}

// What just happened at the table, as data. Sent next to the English prose of
// the 'message' event so clients can word it in the player's own language.
// Mirrored in client/src/types.ts.
export type Notice =
    | { key: 'trick', player: number }
    | { key: 'round', team: number, stake: number, tally: [number, number] }
    | { key: 'draw', tally: [number, number] }
    | { key: 'bura', player: number, team: number, stake: number }
    | { key: 'declined', player: number, team: number, stake: number }

// Wire format. What a single client is allowed to see: it gets its own hand,
// only counts for everyone else's hand and the deck, and no taken piles. This
// is the contract mirrored by client/src/types.ts — keep the two in sync.
export type PlayerView = Omit<Player, 'hand' | 'taken'> & {
    hand: Card[]        // full for the viewer, [] for everyone else
    handCount: number
}

export type GameView = Omit<Room, 'players' | 'deck' | 'idle'> & {
    now: number         // server clock, so clients can correct their own
    players: PlayerView[]
    deckCount: number
}

// Cards
export enum Suite { spades = 'spades', hearts = 'hearts', clubs = 'clubs', diamonds = 'diamonds' }
export type Card = {
    suite: Suite,
    value: string,
    name: string
}

