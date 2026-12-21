import { memo } from 'react'
import Card from './Card'

// The physical deck with the trump card turned up beneath it. Only shown where
// the table has a free centre; phones get the same facts from the top bar.
const Deck = memo(({ count, trump }: { count: number, trump: string }) => (
    <div className="deck" data-deck aria-hidden="true">
        {count > 0 && <Card name={trump} trump />}
        {count > 1 && <span className="card-back" />}
        {count > 0 && <span className="deck-count">{count}</span>}
    </div>
))

export default Deck
