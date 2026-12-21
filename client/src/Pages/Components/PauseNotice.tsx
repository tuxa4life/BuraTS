import { useEffect, useState } from 'react'
import { useLanguage } from '../../i18n/useLanguage'

const secondsUntil = (endsAt: number | undefined): number =>
    endsAt === undefined ? 120 : Math.min(120, Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)))

// Covers the cloth, not the dock, while a missing player has time to return.
const PauseNotice = ({ endsAt, waitingFor }: { endsAt: number | undefined, waitingFor: string[] }) => {
    const { t } = useLanguage()
    const [left, setLeft] = useState(() => secondsUntil(endsAt))

    useEffect(() => {
        const interval = setInterval(() => setLeft(secondsUntil(endsAt)), 500)
        return () => clearInterval(interval)
    }, [endsAt])

    return (
        <div className="pause" role="alertdialog" aria-label={t('game.paused')}>
            <h2>{t('game.paused')}</h2>
            <p>{t('game.waitingReconnect', { names: waitingFor.join(', ') || t('game.aPlayer') })}</p>
            <div className="pause-clock" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>
            <p className="pause-note">{t('game.pauseNote')}</p>
        </div>
    )
}

export default PauseNotice
