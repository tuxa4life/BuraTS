import { describe, it, expect } from 'vitest'
import { handleBura, handlePlayedHand, handleRoundOver, offerDavi, resolveTrick, respondDavi, startRound, trickRevealMs, validatePlay } from '../src/game.js'
import { createRegistry, viewFor } from '../src/rooms.js'
import { Suite } from '../types.js'
import { c, makeRoom } from './helpers.js'

describe('between a decided round and the next deal', () => {
    const declined = () => {
        const room = makeRoom()
        room.players.forEach((p) => (p.hand = [c(Suite.spades, '6'), c(Suite.spades, '7')]))
        offerDavi(room, 0)
        const result = respondDavi(room, 1, 'decline')
        return { room, result }
    }

    it('a declined davi cannot be offered again to score twice', () => {
        const { room } = declined()
        expect(room.players[0]!.points).toBe(1)
        expect(offerDavi(room, 0)).toBe(false)
        expect(respondDavi(room, 1, 'decline')).toBeNull()
        expect(room.players[0]!.points).toBe(1)
    })

    it('no cards can be played', () => {
        const { room } = declined()
        expect(validatePlay(room, 0, [c(Suite.spades, '6')])).toBe(false)
    })

    it('davi cannot be offered with an empty hand after the last trick', () => {
        const room = makeRoom()
        room.players[0]!.taken = [[c(Suite.hearts, 'A')]]
        handleRoundOver(room)
        expect(offerDavi(room, 0)).toBe(false)
    })

    it('a Bura locks the round too', () => {
        const room = makeRoom()
        handleBura(room, 1)
        expect(room.roundOver).toBe(true)
    })

    it('the next deal unlocks play', () => {
        const { room } = declined()
        startRound(room)
        expect(room.roundOver).toBe(false)
        expect(offerDavi(room, room.turn!)).toBe(true)
    })
})

describe('trickWinner', () => {
    const playTrick = () => {
        const room = makeRoom()
        const cards = [c(Suite.spades, '6'), c(Suite.spades, 'A'), c(Suite.hearts, '7'), c(Suite.clubs, 'A')]
        room.players.forEach((p, i) => (p.hand = [cards[i]!]))
        cards.forEach((card, i) => {
            if (i < 3) expect(room.trickWinner).toBeUndefined()
            handlePlayedHand([card], room)
        })
        return room
    }

    it('is known as soon as the fourth hand is down, and matches who takes the trick', () => {
        const room = playTrick()
        expect(room.trickWinner).toBe(2)
        expect(viewFor(room, 'p0').trickWinner).toBe(2)
        expect(resolveTrick(room).winnerIndex).toBe(2)
    })

    it('is cleared once the trick is taken', () => {
        const room = playTrick()
        resolveTrick(room)
        expect(room.trickWinner).toBeUndefined()
    })
})

describe('notices', () => {
    it('describe a decided round as data, with both card tallies', () => {
        const room = makeRoom()
        room.multiplier = 3
        room.players[1]!.taken = [[c(Suite.hearts, 'A'), c(Suite.spades, '10')]]
        room.players[2]!.taken = [[c(Suite.clubs, 'K')]]
        expect(handleRoundOver(room).notice).toEqual({ key: 'round', team: 1, stake: 3, tally: [4, 21] })
    })

    it('report the stake a decline forfeits, not the one offered', () => {
        const room = makeRoom()
        room.multiplier = 2
        offerDavi(room, 0)
        const result = respondDavi(room, 1, 'decline')
        expect(result).toMatchObject({ type: 'round-over', notice: { key: 'declined', player: 1, team: 0, stake: 2 } })
    })
})

describe('trickRevealMs', () => {
    it('grows with the cards on the table, from 3 to 5 seconds', () => {
        expect([1, 2, 3, 4, 5].map(trickRevealMs)).toEqual([3000, 3500, 4000, 4500, 5000])
    })
})

describe('createRegistry', () => {
    it('has no inherited keys, so no room ID can resolve to something else', () => {
        const rooms = createRegistry()
        for (const id of ['constructor', '__proto__', 'toString', 'valueOf']) expect(rooms[id]).toBeUndefined()
    })
})
