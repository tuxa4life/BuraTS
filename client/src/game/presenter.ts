import type { Game } from '../types'
import { cueChange } from './cues'
import { SWEEP_MS } from './flight'
import { isTrickComplete } from './rules'
import { sfx } from '../audio/sfx'

// What the table draws: a game state, plus the seat the finished trick is
// currently being swept to (null the rest of the time).
export type TableView = { game: Game, sweepTo: number | null }

const wasTrickTaken = (prev: Game, next: Game): boolean =>
    prev.started && next.started && prev.id === next.id
    && isTrickComplete(prev) && next.players.every((p) => p.played.length === 0)

// Sits between the socket and React. When a trick is taken the server sends the
// next deal at once; holding it back for one short beat lets the cards travel
// to the winner first. States arriving during that beat replace the held one,
// so the table always ends on the latest state.
export const createPresenter = (show: (view: TableView | null) => void, mySeat: (game: Game) => number) => {
    let current: Game | null = null
    let held: Game | null = null
    let timer: ReturnType<typeof setTimeout> | null = null

    const apply = (next: Game) => {
        cueChange(current, next, mySeat(next))
        current = next
        show({ game: next, sweepTo: null })
    }

    const stop = () => {
        if (timer) clearTimeout(timer)
        timer = null
        held = null
    }

    return {
        push: (next: Game) => {
            if (timer) {
                held = next
                return
            }
            // Timers are throttled in background tabs, so never hold there.
            if (current && wasTrickTaken(current, next) && !document.hidden) {
                const winner = next.lastWinner
                held = next
                sfx('sweep', winner % 2 === mySeat(next) % 2)
                show({ game: current, sweepTo: winner })
                timer = setTimeout(() => {
                    const latest = held
                    stop()
                    if (latest) apply(latest)
                }, SWEEP_MS)
                return
            }
            apply(next)
        },
        clear: () => {
            stop()
            current = null
            show(null)
        },
        // The latest known state, including one still being held back.
        latest: (): Game | null => held ?? current,
    }
}
