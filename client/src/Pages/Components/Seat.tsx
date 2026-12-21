import { memo } from 'react'
import type { Suite } from '../../types'
import { useLanguage } from '../../i18n/useLanguage'
import Avatar from './Avatar'
import Fan, { type SeatPosition } from './Fan'
import SeatBubble from './SeatBubble'

type SeatProps = {
    position: SeatPosition
    id: string
    name: string
    picture: string
    handCount: number
    cards: string
    trump: Suite
    active: boolean
    away: boolean
    // How the finished trick went for this seat, while it is being shown.
    result: 'won' | 'lost' | undefined
}

// A place at the table: who sits there and what they have played. My own place
// has no label, because the dock below it already is me.
const Seat = memo(({ position, id, name, picture, handCount, cards, trump, active, away, result }: SeatProps) => {
    const { t } = useLanguage()

    return (
        <section className="seat" data-position={position} data-result={result} aria-label={name}>
            {position !== 'bottom' && (
                <div className="place" data-active={active || undefined} data-away={away || undefined} data-seat-label>
                    <Avatar src={picture} name={name} />
                    <span className="place-name">{name}</span>
                    {handCount > 0 && (
                        <span className="place-hand" role="img" aria-label={t('game.cardsInHand', { count: handCount })}><i />{handCount}</span>
                    )}
                    <SeatBubble playerID={id} />
                </div>
            )}
            <Fan cards={cards} position={position} trump={trump} />
        </section>
    )
})

export default Seat
