import { type Card, type Player, Suite } from '../types.js'

const cardPowers: Record<string, number> = { '6': 6, '7': 7, '8': 8, '9': 9, J: 10, Q: 11, K: 12, '10': 13, A: 14 }
const getCardPoints = (val: string): number => {
    if (val === 'A') return 11
    if (val === '10') return 10
    if (val === 'K') return 4
    if (val === 'Q') return 3
    if (val === 'J') return 2
    return 0
}

const generateKeys = (): Card[] => {
    const suites = [Suite.spades, Suite.hearts, Suite.clubs, Suite.diamonds]
    const values = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']

    const keys: Card[] = []

    suites.forEach((suite) =>
        values.forEach((value) => {
            const card: Card = {
                suite,
                value,
                name: `${suite}_${value}`,
            }

            keys.push(card)
        })
    )

    return keys
}

const shuffleDeck = (cards: Card[]): Card[] => {
    const shuffled = [...cards]

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
    }

    return shuffled
}

const sortHand = (cards: Card[], trump: Card): Card[] => {
    const suitePriority = {
        clubs: ['clubs', 'hearts', 'spades', 'diamonds'],
        spades: ['spades', 'hearts', 'clubs', 'diamonds'],
        hearts: ['hearts', 'spades', 'diamonds', 'clubs'],
        diamonds: ['diamonds', 'spades', 'hearts', 'clubs'],
    }

    const order = suitePriority[trump.suite]
    // Sort a copy: callers pass live game state (player.played / player.hand)
    // and sorting it in place would silently reorder the room state.
    return [...cards].sort((a, b) => {
        const suiteDiff = order.indexOf(a.suite) - order.indexOf(b.suite)
        if (suiteDiff !== 0) return suiteDiff

        return cardPowers[b.value]! - cardPowers[a.value]!
    })
}

const A_Beats_B = (a: Card, b: Card, trump: Card): boolean => {
    const aVal = cardPowers[a.value]!
    const bVal = cardPowers[b.value]!

    const sameSuites = a.suite === b.suite
    if (sameSuites) {
        if (aVal > bVal) return true
        else return false
    }

    const aTrump = a.suite === trump.suite
    const bTrump = b.suite === trump.suite
    if (aTrump) return true
    if (bTrump) return false

    return false
}

// True when `challenger` beats `current` outright: same number of cards, all
// non-empty, and every card (comparing the two hands sorted the same way)
// beats its counterpart. An empty or mismatched-length hand never wins.
const handBeats = (challenger: Card[], current: Card[], trump: Card): boolean => {
    if (challenger.length === 0 || challenger.length !== current.length) return false
    return challenger.every((card, i) => A_Beats_B(card, current[i]!, trump))
}

// Resolve a trick by walking the players in *play order* starting from the
// leader, so a later follower can only take the trick by beating whoever
// currently holds it. Iterating in seat order (0..3) instead was wrong: with
// non-transitive beats it could hand the trick to an earlier seat that a later
// player had already beaten.
const determineWinner = (players: Player[], trump: Card, leadingIndex: number) => {
    const hands = players.map((player) => sortHand(player.played, trump))
    let winnerIndex = leadingIndex
    for (let step = 1; step < players.length; step++) {
        const idx = (leadingIndex + step) % players.length
        if (handBeats(hands[idx]!, hands[winnerIndex]!, trump)) winnerIndex = idx
    }

    return winnerIndex
}

const gatherPlayedCards = (players: Player[]): Card[][] => {
    const output: Card[][] = []
    players.forEach((player) => output.push(player.played))

    return output
}

export { generateKeys, shuffleDeck, gatherPlayedCards, determineWinner, getCardPoints, sortHand }
