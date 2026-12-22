import { GoogleLogin, GoogleOAuthProvider, type CredentialResponse } from '@react-oauth/google'
import { jwtDecode } from 'jwt-decode'
import { Navigate, useLocation } from 'react-router-dom'
import '../styles/login.css'
import { useToast } from '../Context/useToast'
import { useUser } from '../Context/useUser'
import TestLogin from '../dev/TestLogin'
import LanguageToggle from '../i18n/LanguageToggle'
import { useLanguage } from '../i18n/useLanguage'

interface JwtData {
    name: string
    picture: string
    sub: string
}

// Without a client ID Google's button only shows an error, so a fresh checkout
// leaves it out and offers the test sign-in alone.
const showGoogle = !import.meta.env.DEV || !!import.meta.env.VITE_GOOGLE_CLIENT_ID

const Login = () => {
    const { isLoggedIn, setUser } = useUser()
    const { t, lang } = useLanguage()
    const { showToast } = useToast()
    const from = (useLocation().state as { from?: string } | null)?.from ?? '/'

    const handleResponse = ({ credential }: CredentialResponse) => {
        if (!credential) {
            showToast('login.error')
            return
        }
        const { name, picture, sub } = jwtDecode<JwtData>(credential)
        setUser({ id: sub, username: name, picture })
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
                {showGoogle && (
                    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
                        <GoogleLogin onSuccess={handleResponse} onError={() => showToast('login.error')} size="large" shape="rectangular" width="280" locale={lang === 'en' ? 'en_US' : lang} />
                    </GoogleOAuthProvider>
                )}
                {import.meta.env.DEV && <TestLogin from={from} />}
            </div>
        </main>
    )
}

export default Login
