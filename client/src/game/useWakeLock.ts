import { useEffect } from 'react'

// Keeps the phone's screen on during a game. A sleeping phone drops its
// connection, which pauses the game for all four players.
export const useWakeLock = () => {
    useEffect(() => {
        if (!('wakeLock' in navigator)) return
        let lock: WakeLockSentinel | null = null
        let stopped = false

        // The browser releases the lock whenever the page is hidden, so it has
        // to be requested again each time the page comes back.
        const request = () => {
            if (document.hidden) return
            navigator.wakeLock.request('screen').then((next) => {
                if (stopped) next.release().catch(() => {})
                else lock = next
            }).catch(() => {}) // refused, e.g. in battery saver
        }

        request()
        document.addEventListener('visibilitychange', request)
        return () => {
            stopped = true
            document.removeEventListener('visibilitychange', request)
            lock?.release().catch(() => {})
        }
    }, [])
}
