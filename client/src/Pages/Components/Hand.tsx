import { useEffect, useLayoutEffect, useRef } from 'react'
import { dealIn, slideFrom } from '../../game/flight'
import type { Card as CardType, Suite } from '../../types'
import Card from './Card'

type HandProps = {
    cards: CardType[]
    trump: Suite
    selected: string[]
    onToggle: (name: string) => void
}

const Hand = ({ cards, trump, selected, onToggle }: HandProps) => {
    const ref = useRef<HTMLDivElement>(null)
    const places = useRef(new Map<string, number>())
    const names = cards.map((c) => c.name).join(' ')

    // Compare each card's place with where it was last time: new cards are dealt
    // in from the deck, the rest slide to close the gap. offsetLeft ignores
    // running transforms, so interrupting an animation cannot confuse it.
    useLayoutEffect(() => {
        const slots = [...(ref.current?.children ?? [])] as HTMLElement[]
        const before = places.current
        const now = new Map(slots.map((el) => [el.dataset.slot!, el.offsetLeft]))
        places.current = now

        const dealt: HTMLElement[] = []
        for (const el of slots) {
            const old = before.get(el.dataset.slot!)
            if (old === undefined) dealt.push(el)
            else slideFrom(el, old - now.get(el.dataset.slot!)!)
        }
        if (dealt.length > 0) dealIn(dealt)
    }, [names])

    // Keys 1 to 5 pick cards, for players on a keyboard.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
            if (e.target instanceof HTMLInputElement) return
            const name = names.split(' ')[Number(e.key) - 1]
            if (name) onToggle(name)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [names, onToggle])

    return (
        <div ref={ref} className="hand" style={{ '--n': cards.length } as React.CSSProperties}>
            {cards.map(({ name, suite }) => (
                <button key={name} type="button" data-slot={name} aria-pressed={selected.includes(name)} onClick={() => onToggle(name)}>
                    <Card name={name} trump={suite === trump} />
                </button>
            ))}
        </div>
    )
}

export default Hand
