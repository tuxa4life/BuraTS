import { useEffect, useState } from 'react'
import { useChatMessages } from '../../Context/useSockets'

const VISIBLE_MS = 4500

// Shows a player's newest chat message next to their name for a few seconds, so
// the conversation can be followed without opening the chat over the cards.
const SeatBubble = ({ playerID }: { playerID: string }) => {
    const messages = useChatMessages()
    const latest = messages.filter((m) => m.senderId === playerID).pop()

    // Messages that were already there when the table opened are old news.
    const [expired, setExpired] = useState(latest?.id)
    const id = latest?.id
    useEffect(() => {
        if (!id) return
        const timer = setTimeout(() => setExpired(id), VISIBLE_MS)
        return () => clearTimeout(timer)
    }, [id])

    if (!latest || latest.id === expired) return null
    return <span key={latest.id} className="bubble">{latest.text}</span>
}

export default SeatBubble
