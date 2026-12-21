import type { Suite } from '../../types'

const PATHS: Record<Suite, string> = {
    hearts: 'M50 91C22 68 7 51 7 32 7 18 18 9 29 9c9 0 17 5 21 14C54 14 62 9 71 9c11 0 22 9 22 23 0 19-15 36-43 59Z',
    diamonds: 'M50 5C60 24 71 38 86 50 71 62 60 76 50 95 40 76 29 62 14 50 29 38 40 24 50 5Z',
    spades: 'M50 6C62 26 92 38 92 60c0 13-10 21-21 21-7 0-13-3-17-8 1 9 4 15 11 21H35c7-6 10-12 11-21-4 5-10 8-17 8C18 81 8 73 8 60 8 38 38 26 50 6Z',
    clubs: 'M50 6c12 0 21 9 21 20 0 6-2 10-6 14 3-1 6-2 9-2 12 0 21 9 21 20s-9 20-21 20c-8 0-15-4-20-11 1 12 4 20 12 27H34c8-7 11-15 12-27-5 7-12 11-20 11C14 78 5 69 5 58s9-20 21-20c3 0 6 1 9 2-4-4-6-8-6-14C29 15 38 6 50 6Z',
}

const Suit = ({ suite, className }: { suite: Suite, className?: string }) => (
    <svg className={className} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
        <path d={PATHS[suite]} />
    </svg>
)

export default Suit
