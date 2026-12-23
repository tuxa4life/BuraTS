import { describe, expect, it } from 'vitest'
import { autoPlay } from '../src/autoplay.js'
import { validatePlay } from '../src/game.js'
import { Suite } from '../types.js'
import { c, makeRoom } from './helpers.js'

describe('autoPlay', () => {
    const hand = [c(Suite.hearts, '7'), c(Suite.spades, 'A'), c(Suite.clubs, '9'), c(Suite.spades, '6'), c(Suite.diamonds, '10')]

    it('leads the cheapest single card', () => {
        const room = makeRoom()
        room.players[0]!.hand = [...hand]
        expect(autoPlay(room).map((card) => card.name)).toEqual(['spades_6'])
    })

    it('follows with as many cards as were led and keeps trumps for last', () => {
        const room = makeRoom()
        room.players[3]!.played = [c(Suite.clubs, 'K'), c(Suite.clubs, 'Q'), c(Suite.clubs, 'J')]
        room.players[0]!.hand = [...hand]
        const play = autoPlay(room)
        expect(play.map((card) => card.name)).toEqual(['spades_6', 'clubs_9', 'diamonds_10'])
        expect(validatePlay(room, 0, play)).toBe(true)
    })
})
