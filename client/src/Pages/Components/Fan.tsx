import { memo, useLayoutEffect, useRef } from 'react'
import { playIn } from '../../game/flight'
import type { Suite } from '../../types'
import Card from './Card'

export type SeatPosition = 'bottom' | 'left' | 'top' | 'right'

// One player's cards on the table. `cards` is a space-separated list of names so
// the fan only re-renders when its own cards change.
const Fan = memo(({ cards, position, trump }: { cards: string, position: SeatPosition, trump: Suite }) => {
    const ref = useRef<HTMLDivElement>(null)
    const names = cards ? cards.split(' ') : []

    // Cards already on the table when we arrive (a refresh) just sit there; only
    // later ones are animated in.
    const seen = useRef(new Set(names))
    useLayoutEffect(() => {
        const present = cards ? cards.split(' ') : []
        const added = present.filter((name) => !seen.current.has(name))
        seen.current = new Set(present)
        if (added.length === 0 || !ref.current) return
        playIn(
            [...ref.current.querySelectorAll<HTMLElement>('.card')].filter((el) => added.includes(el.dataset.card!)),
            position,
        )
    }, [cards, position])

    return (
        <div ref={ref} className="fan" style={{ '--n': names.length } as React.CSSProperties}>
            {names.map((name) => <Card key={name} name={name} trump={name.startsWith(trump)} />)}
        </div>
    )
})

export default Fan
