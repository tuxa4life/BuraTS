// Card movement between places on the table, built on the Web Animations API.
// Everything here is cosmetic: cards are always rendered at their final place
// first, so skipping or interrupting an animation never loses state.

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
const EASE_IN = 'cubic-bezier(0.5, 0, 0.75, 0)'

export const DEAL_STAGGER_MS = 70
export const PLAY_STAGGER_MS = 55
export const SWEEP_MS = 420

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Where my own cards were when I played them, so they can travel from the hand
// to the table although they are different elements.
const departures = new Map<string, DOMRect>()

export const rememberDepartures = (cards: Iterable<HTMLElement>) => {
    departures.clear()
    for (const el of cards) if (el.dataset.card) departures.set(el.dataset.card, el.getBoundingClientRect())
}

const takeDeparture = (name: string): DOMRect | undefined => {
    const rect = departures.get(name)
    departures.delete(name)
    return rect
}

const fade = (el: HTMLElement, delay: number) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay, fill: 'backwards' })

// Moves `el` from `from` to where it already is.
const flyFrom = (el: HTMLElement, from: DOMRect, to: DOMRect, delay: number, duration: number, tilt: number) => {
    const dx = from.left + from.width / 2 - (to.left + to.width / 2)
    const dy = from.top + from.height / 2 - (to.top + to.height / 2)
    const scale = Math.max(0.2, from.width / to.width)
    el.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${tilt}deg)` }, { transform: 'none' }],
        { duration, delay, easing: EASE_OUT, fill: 'backwards' },
    )
}

const visibleRect = (selector: string): DOMRect | undefined => {
    for (const el of document.querySelectorAll(selector)) {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0) return rect
    }
}

// New cards in my hand arrive from the deck, one after another.
export const dealIn = (cards: HTMLElement[]) => {
    const deck = visibleRect('[data-deck]')
    const reduced = prefersReducedMotion()
    const targets = cards.map((el) => el.getBoundingClientRect())
    cards.forEach((el, i) => {
        const delay = i * DEAL_STAGGER_MS
        if (reduced || !deck) fade(el, delay)
        else flyFrom(el, deck, targets[i]!, delay, 380, -8)
    })
}

// Played cards arrive from the hand they left: my own from their exact place
// in the dock, everyone else's from the direction of their seat.
export const playIn = (cards: HTMLElement[], seat: 'top' | 'left' | 'right' | 'bottom') => {
    const reduced = prefersReducedMotion()
    const targets = cards.map((el) => el.getBoundingClientRect())
    cards.forEach((el, i) => {
        const delay = i * PLAY_STAGGER_MS
        const to = targets[i]!
        const known = takeDeparture(el.dataset.card ?? '')
        if (reduced) return fade(el, delay)
        if (known) return flyFrom(el, known, to, delay, 300, 0)

        const reach = to.height * 1.1
        const dx = seat === 'left' ? -reach : seat === 'right' ? reach : 0
        const dy = seat === 'top' ? -reach : seat === 'bottom' ? reach : 0
        el.animate(
            [
                { transform: `translate(${dx}px, ${dy}px) scale(1.18) rotate(${dx ? dx / 12 : 7}deg)`, opacity: 0 },
                { opacity: 1, offset: 0.35 },
                { transform: 'none', opacity: 1 },
            ],
            { duration: 280, delay, easing: EASE_OUT, fill: 'backwards' },
        )
    })
}

// Cards that stay in the hand slide over to close the gap.
export const slideFrom = (el: HTMLElement, dx: number) => {
    if (dx === 0 || prefersReducedMotion()) return
    el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 240, easing: EASE_OUT })
}

// The finished trick gathers at the winner's place. The cards unmount when the
// next state arrives, so the end pose is held rather than reset.
export const sweepTo = (cards: HTMLElement[], target: HTMLElement | null) => {
    const reduced = prefersReducedMotion()
    const rects = cards.map((el) => el.getBoundingClientRect())
    const end = target?.getBoundingClientRect()
    cards.forEach((el, i) => {
        const from = rects[i]!
        const frames = reduced || !end
            ? [{ opacity: 1 }, { opacity: 0 }]
            : [
                { transform: 'none', opacity: 1 },
                { opacity: 1, offset: 0.7 },
                {
                    transform: `translate(${end.left + end.width / 2 - from.left - from.width / 2}px, ${end.top + end.height / 2 - from.top - from.height / 2}px) scale(0.3) rotate(${(i % 5) * 9 - 18}deg)`,
                    opacity: 0,
                },
            ]
        el.animate(frames, { duration: SWEEP_MS - 60, delay: (i % 5) * 12, easing: EASE_IN, fill: 'forwards' })
    })
}
