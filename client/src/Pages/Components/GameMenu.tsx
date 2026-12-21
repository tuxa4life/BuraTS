import { useState } from 'react'
import { CARD_ORDER } from '../../game/rules'
import { useLanguage } from '../../i18n/useLanguage'
import SettingsList from './SettingsList'
import Sheet from './Sheet'

type GameMenuProps = { onClose: () => void, onStepAway: () => void, onQuit: () => void }

// Settings, the card order for anyone who needs reminding, and the two ways to
// leave. Quitting ends the game for four people, so it asks once more.
const GameMenu = ({ onClose, onStepAway, onQuit }: GameMenuProps) => {
    const { t } = useLanguage()
    const [confirming, setConfirming] = useState(false)

    return (
        <Sheet title={t('game.menu')} onClose={onClose}>
            <SettingsList />

            <section className="card-order">
                <h3>{t('game.cardOrder')}</h3>
                <ol>
                    {CARD_ORDER.map(([value, points]) => (
                        <li key={value}>{value}<small>{points}</small></li>
                    ))}
                </ol>
                <p>{t('game.cardOrderNote')}</p>
            </section>

            <section className="leave">
                <div className="leave-option">
                    <p>{t('game.stepAwayDesc')}</p>
                    <button type="button" className="button" onClick={onStepAway}>{t('game.stepAway')}</button>
                </div>
                <div className="leave-option">
                    <p>{t('game.quitDesc')}</p>
                    {confirming ? (
                        <div className="leave-confirm">
                            <button type="button" className="button" onClick={() => setConfirming(false)}>{t('game.cancel')}</button>
                            <button type="button" className="button button-danger" onClick={onQuit} autoFocus>{t('game.quitConfirm')}</button>
                        </div>
                    ) : (
                        <button type="button" className="button button-danger-quiet" onClick={() => setConfirming(true)}>{t('game.quitGame')}</button>
                    )}
                </div>
            </section>
        </Sheet>
    )
}

export default GameMenu
