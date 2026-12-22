import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/home.css'
import { useRooms, useSocketActions } from '../Context/useSockets'
import { useUser } from '../Context/useUser'
import TestUserLink from '../dev/TestUserLink'
import LanguageToggle from '../i18n/LanguageToggle'
import { useLanguage } from '../i18n/useLanguage'
import type { Room } from '../types'
import { gamePath, lobbyPath } from '../utils/paths'
import Avatar from './Components/Avatar'

// Same limits the server enforces: at most 14 characters, no whitespace.
const cleanRoomID = (value: string): string => value.toLowerCase().replace(/\s/g, '').slice(0, 14)

const NAME_STEMS = ['ezo', 'supra', 'magida', 'kozi', 'birja', 'aivani']
const randomRoomID = (): string =>
    `${NAME_STEMS[Math.floor(Math.random() * NAME_STEMS.length)]}-${Math.floor(100 + Math.random() * 900)}`

const Home = () => {
    const [name, setName] = useState('')
    const { user, logOut } = useUser()
    const rooms = useRooms()
    const { joinRoom, getRooms } = useSocketActions()
    const { t } = useLanguage()
    const navigate = useNavigate()

    useEffect(() => {
        getRooms()
    }, [getRooms])

    if (!user) return null

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault()
        const roomID = name || randomRoomID()
        joinRoom(roomID, true)
        navigate(lobbyPath(roomID))
    }

    // Started games drop straight back to the table, lobbies to the lobby.
    const enter = (room: Room) => {
        joinRoom(room.id)
        navigate(room.started ? gamePath(room.id) : lobbyPath(room.id))
    }

    // "Your games": rooms the user is seated in (typically a started game they
    // stepped away from). "Open tables": lobbies they aren't in yet that still
    // have a free seat. Other people's started games are hidden — there's
    // nothing to join there.
    const isMine = (room: Room) => room.players.some((p) => p.id === user.id)
    const mine = rooms.filter(isMine)
    const open = rooms.filter((room) => !room.started && room.playerCount < 4 && !isMine(room))

    return (
        <main className="cloth-page home">
            <header className="home-header">
                <Avatar src={user.picture} name={user.username} />
                <h1>{user.username}</h1>
                <LanguageToggle />
                <button type="button" className="button button-quiet" onClick={logOut}>{t('home.logOut')}</button>
            </header>

            {mine.length > 0 && (
                <section>
                    <h2>{t('home.yourGames')}</h2>
                    <ul className="tables">
                        {mine.map((room) => <TableRow key={room.id} room={room} action={t('home.rejoin')} onEnter={enter} mine />)}
                    </ul>
                </section>
            )}

            <section>
                <h2>{t('home.newTable')}</h2>
                <form className="new-table" onSubmit={handleCreate}>
                    <label htmlFor="table-name">{t('home.roomIdLabel')}</label>
                    <input
                        id="table-name"
                        className="field"
                        value={name}
                        onChange={(e) => setName(cleanRoomID(e.target.value))}
                        aria-describedby="table-name-hint"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                    />
                    <button type="submit" className="button button-primary">{t('home.createRoom')}</button>
                    <p id="table-name-hint">{t('home.roomIdHint')}</p>
                </form>
            </section>

            <section>
                <h2>{t('home.openTables')}</h2>
                {open.length > 0 ? (
                    <ul className="tables">
                        {open.map((room) => <TableRow key={room.id} room={room} action={t('home.joinRoom')} onEnter={enter} />)}
                    </ul>
                ) : (
                    <p className="no-tables">{t('home.noRooms')}</p>
                )}
            </section>
            {import.meta.env.DEV && <TestUserLink path="/" taken={[user.username]} />}
        </main>
    )
}

const TableRow = ({ room, action, onEnter, mine = false }: { room: Room, action: string, onEnter: (room: Room) => void, mine?: boolean }) => {
    const { t } = useLanguage()
    return (
        <li>
            <span className="table-name">
                {room.id}
                {mine && <small>{room.started ? t('home.inProgress') : t('home.inLobby')}</small>}
            </span>
            <span className="table-seats" role="img" aria-label={t('home.seats', { count: room.playerCount })}>
                {Array.from({ length: 4 }, (_, i) => {
                    const player = room.players[i]
                    return player ? <Avatar key={player.id} src={player.picture} name={player.username} /> : <span key={i} className="avatar" data-empty />
                })}
            </span>
            <button type="button" className={`button ${mine ? 'button-primary' : ''}`} onClick={() => onEnter(room)}>{action}</button>
        </li>
    )
}

export default Home
