import { useEffect, useState } from 'react'
import '../../styles/card.css'
import '../../styles/status.css'

type StatusScreenProps = {
    title: string
    message?: string
    loading?: boolean
    action?: { label: string, onClick: () => void }
}

// Full-screen status (connecting / joining / not found / server down). While
// loading, the three cards are dealt in a slow loop to signal activity.
const StatusScreen = ({ title, message, loading = false, action }: StatusScreenProps) => (
    <main className="cloth-page status" role="status">
        <div className="status-cards" data-loading={loading || undefined} aria-hidden="true">
            <span className="card-back" />
            <span className="card-back" />
            <span className="card-back" />
        </div>
        <h1>{title}</h1>
        {message && <p>{message}</p>}
        {action && <button type="button" className="button button-primary" onClick={action.onClick}>{action.label}</button>}
    </main>
)

// Renders `loading` until `timeoutMs` elapses, then `fallback` instead. State
// lives here so simply unmounting it (e.g. once connected / once game data
// arrives) resets the timer for the next time the gate appears.
export const TimedFallback = ({ timeoutMs, loading, fallback }: { timeoutMs: number, loading: React.ReactNode, fallback: React.ReactNode }) => {
    const [timedOut, setTimedOut] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setTimedOut(true), timeoutMs)
        return () => clearTimeout(timer)
    }, [timeoutMs])

    return <>{timedOut ? fallback : loading}</>
}

export default StatusScreen
