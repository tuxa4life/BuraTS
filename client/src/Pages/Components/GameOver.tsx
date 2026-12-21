import type { GameOver as Result } from '../../types'
import { WIN_SCORE } from '../../game/rules'
import { useLanguage } from '../../i18n/useLanguage'

type GameOverProps = { result: Result, myTeam: number | undefined, onRematch: () => void, onHome: () => void }

const GameOver = ({ result, myTeam, onRematch, onHome }: GameOverProps) => {
    const { t } = useLanguage()
    const [a, b] = result.teams
    const winner = result.winner ?? ((a?.points ?? 0) >= (b?.points ?? 0) ? 0 : 1)
    const title = myTeam === undefined ? result.message : myTeam === winner ? t('game.youWon') : t('game.youLost')

    return (
        <main className="cloth-page game-over" data-won={myTeam === winner || undefined}>
            <h1>{title}</h1>
            <ol className="final-scores">
                {[winner, 1 - winner].map((index) => {
                    const team = result.teams[index]
                    if (!team) return null
                    return (
                        <li key={index} data-winner={index === winner || undefined} data-side={myTeam === undefined || index === myTeam ? 'us' : 'them'}>
                            <span className="final-names">{team.names.filter(Boolean).join(' & ')}</span>
                            <span className="final-points">{team.points}</span>
                            <span className="score-pips" aria-hidden="true">
                                {Array.from({ length: WIN_SCORE }, (_, i) => <i key={i} data-on={i < team.points || undefined} />)}
                            </span>
                        </li>
                    )
                })}
            </ol>
            <div className="page-actions">
                <button type="button" className="button button-primary" onClick={onRematch}>{t('game.rematch')}</button>
                <button type="button" className="button" onClick={onHome}>{t('common.backToHome')}</button>
            </div>
        </main>
    )
}

export default GameOver
