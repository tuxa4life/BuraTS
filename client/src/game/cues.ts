import { buzz, sfx } from '../audio/sfx'
import type { Game, Notice } from '../types'
import { DEAL_STAGGER_MS, PLAY_STAGGER_MS } from './flight'
import { canAct, teamOf } from './rules'

// Turns the difference between two game states into sound and vibration. The
// server sends whole states, not events, so this is where events are recovered.
export const cueChange = (prev: Game | null, next: Game, me: number) => {
    if (!prev || !next.started) return

    const newDeal = !prev.started || next.deckCount > prev.deckCount
    if (newDeal) sfx('shuffle')

    next.players.forEach((player, seat) => {
        const added = player.played.length - (prev.players[seat]?.played.length ?? 0)
        if (added > 0 && !newDeal) sfx('play', added, PLAY_STAGGER_MS / 1000)
    })

    const before = newDeal ? 0 : (prev.players[me]?.hand.length ?? 0)
    const drawn = (next.players[me]?.hand.length ?? 0) - before
    if (drawn > 0) sfx('deal', drawn, DEAL_STAGGER_MS / 1000)

    if (next.davi.pending && (!prev.davi.pending || next.davi.level > prev.davi.level)) {
        sfx('davi', next.davi.level)
        if (next.davi.to === me) buzz([30, 60, 30])
    } else if (prev.davi.pending && !next.davi.pending && next.multiplier > prev.multiplier) {
        sfx('accept')
    } else if (canAct(next, me) && !canAct(prev, me)) {
        sfx('turn')
        buzz(35)
    }

    if (next.paused && !prev.paused) sfx('pause')
    if (!next.paused && prev.paused) sfx('resume')
}

export const cueNotice = (notice: Notice, me: number) => {
    if (notice.key === 'trick') return
    if (notice.key === 'draw') return sfx('draw')
    if (notice.key === 'bura') {
        buzz([40, 40, 40, 40, 120])
        return sfx('bura')
    }
    sfx(notice.team === teamOf(me) ? 'roundWon' : 'roundLost')
}
