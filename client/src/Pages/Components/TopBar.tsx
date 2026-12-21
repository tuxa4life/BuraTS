import { memo } from 'react'
import type { Suite } from '../../types'
import { WIN_SCORE } from '../../game/rules'
import { useLanguage } from '../../i18n/useLanguage'
import type { TranslationKey } from '../../i18n/translations'
import Suit from './Suit'

type TopBarProps = {
    us: number
    them: number
    ourNames: string
    theirNames: string
    stake: number
    trump: string
    deckCount: number
    children: React.ReactNode
}

const TeamScore = ({ side, label, names, points }: { side: 'us' | 'them', label: string, names: string, points: number }) => (
    <div className="score" data-side={side} title={names}>
        <span className="score-label">{label}</span>
        <span className="score-points" key={points}>{points}</span>
        <span className="score-pips" aria-hidden="true">
            {Array.from({ length: WIN_SCORE }, (_, i) => <i key={i} data-on={i < points || undefined} />)}
        </span>
    </div>
)

// Everything that is true for the whole round: score, stake, trump, cards left.
const TopBar = memo(({ us, them, ourNames, theirNames, stake, trump, deckCount, children }: TopBarProps) => {
    const { t } = useLanguage()
    const [suite, value] = trump.split('_') as [Suite, string]
    const red = suite === 'hearts' || suite === 'diamonds'
    const suitName = t(`suit.${suite}` as TranslationKey)
    const trumpLabel = deckCount > 0
        ? t('game.trump', { card: `${value} ${suitName}`, count: deckCount })
        : t('game.trumpOnly', { suit: suitName })

    return (
        <header className="bar">
            <div className="bar-info">
                <TeamScore side="us" label={t('game.us')} names={ourNames} points={us} />
                <TeamScore side="them" label={t('game.them')} names={theirNames} points={them} />
                <span key={stake} className="stake" data-raised={stake > 1 || undefined} role="img" aria-label={t('game.stake', { stake })}>×{stake}</span>
                <span className="trump" data-deck role="img" aria-label={trumpLabel} title={trumpLabel}>
                    <span className="trump-card" data-ink={red ? 'red' : 'black'}>
                        {deckCount > 0 && value}
                        <Suit suite={suite} />
                    </span>
                    {deckCount > 0 && <span className="trump-count">{deckCount}</span>}
                </span>
            </div>
            <div className="bar-tools">{children}</div>
        </header>
    )
})

export default TopBar
