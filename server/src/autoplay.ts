import type { Card, Room } from '../types.js'
import { cardPowers, getCardPoints } from './cards.js'

// What is played for someone who let their time run out: the cards that cost
// the least. Trumps go last, then points, then strength.
export const autoPlay = (room: Room): Card[] => {
    const hand = room.players[room.turn ?? -1]?.hand ?? []
    const cost = (card: Card) =>
        (card.suite === room.trump?.suite ? 1000 : 0) + getCardPoints(card.value) * 20 + cardPowers[card.value]!
    const count = room.players.find((p) => p.played.length > 0)?.played.length ?? 1
    return [...hand].sort((a, b) => cost(a) - cost(b)).slice(0, count)
}
