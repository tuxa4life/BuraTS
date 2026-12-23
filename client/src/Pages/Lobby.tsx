import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import '../styles/lobby.css'
import { useSocketActions, useTable } from '../Context/useSockets'
import { useToast } from '../Context/useToast'
import { useUser } from '../Context/useUser'
import TestUserLink from '../dev/TestUserLink'
import LanguageToggle from '../i18n/LanguageToggle'
import { useLanguage } from '../i18n/useLanguage'
import type { Player } from '../types'
import { lobbyPath } from '../utils/paths'
import Avatar from './Components/Avatar'
import { CheckIcon, LinkIcon, ShareIcon } from './Components/Icons'
import NotFound from './Components/NotFound'
import StatusScreen, { TimedFallback } from './Components/StatusScreen'

// How long to keep showing "Joining…" before concluding the room isn't there.
// The connection gate in App already guarantees the socket is up, so a real
// join answers in well under a second.
const JOIN_TIMEOUT_MS = 10 * 1000

const canShare = typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches

const Lobby = () => {
    const { view } = useTable()
    const { leaveRoom, joinRoom, triggerStart, setTeam } = useSocketActions()
    const { user } = useUser()
    const { t } = useLanguage()
    const { showToast } = useToast()
    const [copied, setCopied] = useState(false)
    const navigate = useNavigate()
    const { roomID } = useParams()

    const game = view?.game.id === roomID ? view?.game : undefined
    const seated = !!game
    useEffect(() => {
        if (roomID && !seated && user) joinRoom(roomID)
    }, [roomID, seated, user, joinRoom])

    // Everyone here is about to need the table, so have it ready before the deal.
    useEffect(() => {
        void import('./Game')
    }, [])

    if (!game) {
        return (
            <TimedFallback
                timeoutMs={JOIN_TIMEOUT_MS}
                loading={<StatusScreen loading title={t('lobby.joining.title')} message={t('lobby.joining.message')} />}
                fallback={<NotFound title={t('lobby.notFound.title')} message={t('lobby.notFound.message')} />}
            />
        )
    }

    const host = game.players[0]
    const isHost = host?.id === user?.id
    const myTeam = game.players.find((p) => p.id === user?.id)?.team
    const teams = [0, 1].map((team) => game.players.filter((p) => p.team === team))
    const missing = game.players.filter((p) => game.disconnected.includes(p.id))
    const balanced = teams.every((team) => team.length === 2)
    const ready = balanced && missing.length === 0
    const url = window.location.origin + lobbyPath(game.id)

    // The clipboard only exists on https and localhost, hence the try around it all.
    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            showToast('lobby.cannotCopy')
        }
    }

    // Dismissing the system share sheet rejects the promise; that is not an error.
    const shareLink = () => {
        navigator.share({ title: 'Bura', url }).catch(() => {})
    }

    const status = game.players.length < 4
        ? t('lobby.needPlayers', { count: game.players.length })
        : !balanced ? t('lobby.needTeams')
        : missing.length > 0 ? t('game.waitingReconnect', { names: missing.map((p) => p.username).join(', ') }) : isHost ? '' : t('lobby.waitingHost', { name: host?.username ?? '' })

    const renderSeat = (player: Player | undefined, key: string) => (
        <li key={key} className="lobby-seat" data-empty={!player || undefined} data-me={player?.id === user?.id || undefined} data-away={(player && missing.includes(player)) || undefined}>
            {player ? <Avatar src={player.picture} name={player.username} /> : <span className="avatar" data-empty />}
            <span className="lobby-seat-name">{player?.username ?? t('lobby.emptySlot')}</span>
            {player && player.id === host?.id && <small>{t('lobby.host')}</small>}
            {player && player.id === user?.id && player.id !== host?.id && <small>{t('lobby.you')}</small>}
        </li>
    )

    return (
        <main className="cloth-page lobby">
            <header className="lobby-header">
                <h1>{game.id}</h1>
                <LanguageToggle />
            </header>

            <section className="invite">
                <p>{t('lobby.invite')}</p>
                {canShare && <button type="button" className="button" onClick={shareLink}><ShareIcon />{t('lobby.share')}</button>}
                <button type="button" className="button" onClick={copyLink} aria-live="polite">
                    {copied ? <CheckIcon /> : <LinkIcon />}{copied ? t('lobby.copied') : t('lobby.copy')}
                </button>
            </section>

            {import.meta.env.DEV && game.players.length < 4 && (
                <TestUserLink path={lobbyPath(game.id)} taken={game.players.map((p) => p.username)} />
            )}

            <div className="teams">
                {teams.map((players, team) => {
                    const label = t(team === 0 ? 'lobby.team1' : 'lobby.team2')
                    return (
                        <section key={team} className="team" aria-label={label}>
                            <h2>{label}</h2>
                            <ul>{Array.from({ length: Math.max(2, players.length) }, (_, i) => renderSeat(players[i], players[i]?.id ?? `empty-${i}`))}</ul>
                            <button type="button" className="button button-quiet" disabled={myTeam === team} onClick={() => setTeam(team)}>
                                {t('lobby.joinTeam', { team: label })}
                            </button>
                        </section>
                    )
                })}
            </div>

            <footer className="lobby-footer">
                <p role="status">{status}</p>
                <div className="page-actions">
                    <button
                        type="button"
                        className="button"
                        onClick={() => {
                            leaveRoom()
                            navigate('/')
                        }}
                    >
                        {t('lobby.leaveRoom')}
                    </button>
                    {isHost && <button type="button" className="button button-primary" disabled={!ready} onClick={triggerStart}>{t('lobby.startGame')}</button>}
                </div>
            </footer>
        </main>
    )
}

export default Lobby
