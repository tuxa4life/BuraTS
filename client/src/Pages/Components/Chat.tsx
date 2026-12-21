import { useEffect, useRef, useState } from 'react'
import { useChatMessages, useSocketActions } from '../../Context/useSockets'
import { useLanguage } from '../../i18n/useLanguage'
import Avatar from './Avatar'
import { ChatIcon, CloseIcon, SendIcon } from './Icons'
import '../../styles/chat.css'

export type Status = { main: string, hint?: string, mine?: boolean }

// The chat button for the top bar together with the panel it opens. The panel is
// not modal: on wide screens the game stays playable next to it.
const Chat = ({ currentUserID, status }: { currentUserID: string | undefined, status: Status }) => {
    const messages = useChatMessages()
    const { sendChat } = useSocketActions()
    const { t } = useLanguage()
    const [open, setOpenRaw] = useState(false)
    const [draft, setDraft] = useState('')

    // Id of the newest message when the panel was last opened or closed. Unread
    // is derived from it, so no effect has to track arrivals. An id rather than a
    // count: the list is capped, so its length stops growing.
    const newestID = messages[messages.length - 1]?.id
    const [seenID, setSeenID] = useState(newestID)

    const setOpen = (next: boolean) => {
        setSeenID(newestID)
        setOpenRaw(next)
    }

    const unread = open
        ? 0
        : messages.slice(messages.findIndex((m) => m.id === seenID) + 1).filter((m) => m.senderId !== currentUserID).length

    const inputRef = useRef<HTMLInputElement>(null)
    const listRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        // Opening the on-screen keyboard uninvited would hide the messages.
        if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus()
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpenRaw(false)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open])

    // Keep the conversation pinned to the latest message while open.
    useEffect(() => {
        if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
    }, [messages, open])

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault()
        if (!draft.trim()) return
        sendChat(draft)
        setDraft('')
    }

    return (
        <>
            <button type="button" className="icon-button" onClick={() => setOpen(!open)} aria-label={open ? t('chat.close') : t('chat.open')} aria-expanded={open}>
                <ChatIcon />
                {unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}
            </button>

            {open && (
                <section className="chat" aria-label={t('chat.title')}>
                    <header className="sheet-header">
                        <h2>{t('chat.title')}</h2>
                        <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label={t('chat.close')}><CloseIcon /></button>
                    </header>

                    {/* On a phone the panel hides the dock, so the turn is shown here too. */}
                    {status.main && (
                        <button type="button" className="chat-status" data-active={status.mine || undefined} onClick={() => setOpen(false)}>{status.main}</button>
                    )}

                    <div className="chat-messages" ref={listRef} role="log">
                        {messages.length === 0 && <p className="chat-empty">{t('chat.empty')}</p>}
                        {messages.map((m, i) => {
                            const mine = m.senderId === currentUserID
                            const continued = messages[i - 1]?.senderId === m.senderId
                            return (
                                <div key={m.id} className="chat-message" data-mine={mine || undefined} data-continued={continued || undefined}>
                                    {!mine && !continued && (
                                        <span className="chat-sender"><Avatar src={m.picture} name={m.username} />{m.username}</span>
                                    )}
                                    <span className="chat-text">{m.text}</span>
                                </div>
                            )
                        })}
                    </div>

                    <form className="chat-form" onSubmit={handleSend}>
                        <input
                            ref={inputRef}
                            className="field"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder={t('chat.placeholder')}
                            aria-label={t('chat.placeholder')}
                            maxLength={500}
                            autoComplete="off"
                            enterKeyHint="send"
                        />
                        <button type="submit" className="icon-button icon-button-solid" aria-label={t('chat.send')}><SendIcon /></button>
                    </form>
                </section>
            )}
        </>
    )
}

export default Chat
