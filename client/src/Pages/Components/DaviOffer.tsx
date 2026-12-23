import { MAX_DAVI } from '../../game/rules'
import TurnClock from './TurnClock'
import { useLanguage } from '../../i18n/useLanguage'
import { daviWord } from '../../i18n/translations'

type DaviOfferProps = {
    from: string
    level: number
    stake: number
    endsAt: number | undefined
    onRespond: (action: 'accept' | 'decline' | 'challenge') => void
}

// The question put to the challenged player. It takes the place of the status line
// and the buttons in the dock, so it never covers a card: the answer depends on
// the hand below it and, in the middle of a trick, on the table above it.
const DaviOffer = ({ from, level, stake, endsAt, onRespond }: DaviOfferProps) => {
    const { t, lang } = useLanguage()

    return (
        <>
            <div className="dock-status offer" data-active role="alert">
                <strong>{t('game.daviOffer', { name: from, word: daviWord(lang, level) })} <span className="stake" data-raised>×{level}</span>{endsAt !== undefined && <TurnClock key={endsAt} endsAt={endsAt} />}</strong>
                <span>{t('game.daviStakes', { next: level, now: stake })}</span>
            </div>
            <div className="offer-actions">
                <button type="button" className="button" onClick={() => onRespond('decline')}>{t('game.decline')}</button>
                {level < MAX_DAVI && (
                    <button type="button" className="button button-stake" onClick={() => onRespond('challenge')}>
                        {daviWord(lang, level + 1)} ×{level + 1}
                    </button>
                )}
                <button type="button" className="button button-primary" onClick={() => onRespond('accept')}>{t('game.accept')}</button>
            </div>
        </>
    )
}

export default DaviOffer
