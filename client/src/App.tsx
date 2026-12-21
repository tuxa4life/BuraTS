import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useUser } from './Context/useUser'
import { useConnected, useTable } from './Context/useSockets'
import Home from './Pages/Home'
import StatusScreen, { TimedFallback } from './Pages/Components/StatusScreen'
import { useLanguage } from './i18n/useLanguage'

// Google's sign-in code is only fetched by people who are signed out, and the
// table by people heading into a room (Lobby warms it up in advance).
const Login = lazy(() => import('./Pages/Login'))
const Lobby = lazy(() => import('./Pages/Lobby'))
const Game = lazy(() => import('./Pages/Game'))

// The server is hosted on Render and cold-starts after idling, so the first
// connection can legitimately take a minute or more. Past this window we
// assume it's actually down rather than waking up.
const CONNECT_TIMEOUT_MS = 2 * 60 * 1000

const App = () => {
    const { isLoggedIn } = useUser()
    const connected = useConnected()
    const { view } = useTable()
    const { t } = useLanguage()
    const location = useLocation()

    const connecting = <StatusScreen loading title={t('app.connecting.title')} message={t('app.connecting.message')} />
    const down = (
        <StatusScreen
            title={t('app.down.title')}
            message={t('app.down.message')}
            action={{ label: t('app.down.action'), onClick: () => window.location.reload() }}
        />
    )

    // Every page needs the socket, so nothing renders before the first
    // connection. A drop in the middle of a room is different: the table stays
    // up under a small notice, because most drops heal within a second or two.
    if (!connected && !view) return <TimedFallback timeoutMs={CONNECT_TIMEOUT_MS} loading={connecting} fallback={down} />

    // Remember where a signed-out visitor was heading, so an invite link still
    // leads to the room after they sign in.
    if (!isLoggedIn && location.pathname !== '/login') return <Navigate to="/login" replace state={{ from: location.pathname }} />

    return (
        <>
            {!connected && (
                <TimedFallback
                    timeoutMs={CONNECT_TIMEOUT_MS}
                    loading={<div className="reconnecting" role="status">{t('app.reconnecting')}</div>}
                    fallback={<div className="reconnecting-down">{down}</div>}
                />
            )}
            <Suspense fallback={<StatusScreen loading title={t('common.loading')} />}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/lobby/:roomID" element={<Lobby />} />
                    <Route path="/game/:roomID" element={<Game />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
        </>
    )
}

export default App
