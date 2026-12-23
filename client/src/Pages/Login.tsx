import { useEffect, useState } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { Navigate, useLocation } from 'react-router-dom'
import '../styles/login.css'
import { fetchConfig, signInAsGuest, signInWithGoogle, type ServerConfig } from '../api'
import { useToast } from '../Context/useToast'
import { useUser } from '../Context/useUser'
import LanguageToggle from '../i18n/LanguageToggle'
import { useLanguage } from '../i18n/useLanguage'
import type { User } from '../types'

const Login = () => {
    const { isLoggedIn, setUser } = useUser()
    const { t, lang } = useLanguage()
    const { showToast } = useToast()
    const [config, setConfig] = useState<ServerConfig | null>(null)
    const [name, setName] = useState('')
    const [busy, setBusy] = useState(false)
    const from = (useLocation().state as { from?: string } | null)?.from ?? '/'

    // The server decides how people sign in, so one build fits every deployment.
    useEffect(() => {
        fetchConfig().then(setConfig, () => showToast('login.error'))
    }, [showToast])

    const signIn = async (request: Promise<User>) => {
        setBusy(true)
        try {
            setUser(await request)
        } catch {
            showToast('login.error')
            setBusy(false)
        }
    }

    const handleGuest = (e: React.FormEvent) => {
        e.preventDefault()
        if (name.trim()) void signIn(signInAsGuest(name))
    }

    // Also covers visiting /login while already signed in.
    if (isLoggedIn) return <Navigate to={from} replace />

    return (
        <main className="cloth-page login">
            <div className="login-tools"><LanguageToggle /></div>
            <div className="login-medallion" aria-hidden="true" />
            <div className="login-panel">
                <h1>Bura 4 Kaca 5 Karta</h1>
                <p>{t('login.subtitle')}</p>
                {config?.googleClientId && (
                    <GoogleOAuthProvider clientId={config.googleClientId}>
                        <GoogleLogin
                            onSuccess={({ credential }) => void signIn(signInWithGoogle(credential ?? ''))}
                            onError={() => showToast('login.error')}
                            size="large"
                            shape="rectangular"
                            width="280"
                            locale={lang === 'en' ? 'en_US' : lang}
                        />
                    </GoogleOAuthProvider>
                )}
                {config?.allowGuests && (
                    <form className="guest-login" onSubmit={handleGuest}>
                        <label htmlFor="guest-name">{t('login.name')}</label>
                        <input id="guest-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="nickname" required />
                        <button type="submit" className={`button ${config.googleClientId ? '' : 'button-primary'}`} disabled={busy || !name.trim()}>{t('login.play')}</button>
                    </form>
                )}
            </div>
        </main>
    )
}

export default Login
