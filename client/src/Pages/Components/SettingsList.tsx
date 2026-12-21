import { useEffect, useState } from 'react'
import { canVibrate, setSwitch, useSwitch } from '../../audio/settings'
import { buzz, sfx } from '../../audio/sfx'
import { useLanguage } from '../../i18n/useLanguage'
import LanguageToggle from '../../i18n/LanguageToggle'
import { FullscreenIcon, LanguageIcon, SoundIcon, VibrateIcon } from './Icons'

type SwitchRowProps = { icon: React.ReactNode, label: string, on: boolean, onChange: (on: boolean) => void }

const SwitchRow = ({ icon, label, on, onChange }: SwitchRowProps) => (
    <button type="button" className="setting" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
        {icon}
        <span>{label}</span>
        <span className="switch" aria-hidden="true" />
    </button>
)

const SettingsList = () => {
    const { t } = useLanguage()
    const sound = useSwitch('sound')
    const haptics = useSwitch('haptics')

    // Follow the real state, which also changes through Escape or a swipe.
    const [fullscreen, setFullscreen] = useState(() => !!document.fullscreenElement)
    useEffect(() => {
        const onChange = () => setFullscreen(!!document.fullscreenElement)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const toggleFullscreen = (on: boolean) => {
        if (on) document.documentElement.requestFullscreen().catch(() => {})
        else document.exitFullscreen().catch(() => {})
    }

    return (
        <div className="settings">
            <SwitchRow
                icon={<SoundIcon />}
                label={t('game.sound')}
                on={sound}
                onChange={(on) => {
                    setSwitch('sound', on)
                    if (on) sfx('turn')
                }}
            />
            {canVibrate && (
                <SwitchRow
                    icon={<VibrateIcon />}
                    label={t('game.vibration')}
                    on={haptics}
                    onChange={(on) => {
                        setSwitch('haptics', on)
                        if (on) buzz(35)
                    }}
                />
            )}
            {document.fullscreenEnabled && (
                <SwitchRow icon={<FullscreenIcon />} label={t('game.fullscreen')} on={fullscreen} onChange={toggleFullscreen} />
            )}
            <div className="setting">
                <LanguageIcon />
                <span>{t('game.language')}</span>
                <LanguageToggle />
            </div>
        </div>
    )
}

export default SettingsList
