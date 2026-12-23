import { useEffect, useState } from 'react'

// Only the last stretch is shown: a clock that is always there rushes people.
const SHOW_BELOW_S = 20

const secondsLeft = (endsAt: number) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))

// Seconds until the server acts for whoever is on turn. Give it `endsAt` as key.
const TurnClock = ({ endsAt }: { endsAt: number }) => {
    const [left, setLeft] = useState(() => secondsLeft(endsAt))

    useEffect(() => {
        const interval = setInterval(() => setLeft(secondsLeft(endsAt)), 250)
        return () => clearInterval(interval)
    }, [endsAt])

    return left <= SHOW_BELOW_S ? <b className="turn-clock" role="timer" aria-live="off">0:{String(left).padStart(2, '0')}</b> : null
}

export default TurnClock
