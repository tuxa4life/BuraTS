import type { Card, Game, Suite } from '../types'

// Client-side copies of a few server rules. They only drive the interface (what
// is highlighted, which button shows); the server decides what is legal.

// Must match MAX_DAVI and WIN_SCORE in server/src/game.ts.
export const MAX_DAVI = 11
export const WIN_SCORE = 11

// Strongest to weakest, with the points each card is worth when taken.
export const CARD_ORDER: [value: string, points: number][] = [
    ['A', 11], ['10', 10], ['K', 4], ['Q', 3], ['J', 2], ['9', 0], ['8', 0], ['7', 0], ['6', 0],
]

export const teamOf = (seat: number): number => seat % 2

// Trumps first, then suits in alternating colours so neighbours are easy to tell apart.
const SUIT_ORDER: Record<Suite, Suite[]> = {
    clubs: ['clubs', 'hearts', 'spades', 'diamonds'],
    spades: ['spades', 'hearts', 'clubs', 'diamonds'],
    hearts: ['hearts', 'spades', 'diamonds', 'clubs'],
    diamonds: ['diamonds', 'spades', 'hearts', 'clubs'],
}

const strength = (card: Card): number => CARD_ORDER.findIndex(([value]) => value === card.value)

export const sortCards = (cards: Card[], trump: Card | undefined): Card[] => {
    if (!trump) return cards
    const order = SUIT_ORDER[trump.suite]
    return [...cards].sort((a, b) => order.indexOf(a.suite) - order.indexOf(b.suite) || strength(a) - strength(b))
}

export const isBura = (cards: Card[], trump: Card | undefined): boolean =>
    cards.length === 5 && !!trump && cards.every((c) => c.suite === trump.suite)

// How many cards each follower must play, or 0 while nobody has led yet.
export const leadCount = (game: Game): number => game.players.find((p) => p.played.length > 0)?.played.length ?? 0

export const isTrickComplete = (game: Game): boolean => game.players.length === 4 && game.players.every((p) => p.played.length > 0)

// Whether this seat may play or offer davi right now.
export const canAct = (game: Game, seat: number): boolean => {
    const player = game.players[seat]
    return !!player && game.started && game.turn === seat && !game.paused && !game.davi.pending && !game.roundOver
        && player.played.length === 0 && player.hand.length > 0
}

// Cuts a selection down to something that could be legal: a lead keeps to the
// suit picked last, a follow keeps the most recent cards up to the lead's
// count. Tapping another card therefore swaps instead of raising an error.
export const legalSelection = (names: string[], hand: Card[], lead: number, leading: boolean): string[] => {
    const held = names.flatMap((name) => hand.find((c) => c.name === name) ?? [])
    const last = held[held.length - 1]
    if (!last) return []
    const kept = leading ? held.filter((c) => c.suite === last.suite) : held
    return (lead > 0 ? kept.slice(-lead) : kept).map((c) => c.name)
}
