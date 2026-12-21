import { memo } from 'react'
import type { Suite } from '../../types'
import { useLanguage } from '../../i18n/useLanguage'
import type { TranslationKey } from '../../i18n/translations'
import Suit from './Suit'
import '../../styles/card.css'

const COURTS = ['J', 'Q', 'K']

// A card face drawn in the DOM. The rank and suit sit in a narrow column on the
// left edge, sized so they stay readable when only that strip of the card shows
// in a fan. Everything scales from one custom property, --cw (card width).
//
// Takes the card's name ("hearts_10") rather than the object: every state from
// the server carries fresh objects, and a string lets memo skip the re-render.
const Card = memo(({ name, trump = false }: { name: string, trump?: boolean }) => {
    const { t } = useLanguage()
    const [suite, value] = name.split('_') as [Suite, string]
    const red = suite === 'hearts' || suite === 'diamonds'

    return (
        <span
            className="card"
            data-card={name}
            data-ink={red ? 'red' : 'black'}
            data-rank={value}
            data-trump={trump || undefined}
            role="img"
            aria-label={`${value} ${t(`suit.${suite}` as TranslationKey)}`}
        >
            <span className="card-index" aria-hidden="true">
                <span className="card-rank">{value}</span>
                <Suit suite={suite} />
            </span>
            {COURTS.includes(value) ? <span className="card-court" /> : <Suit suite={suite} className="card-pip" />}
        </span>
    )
})

export default Card
