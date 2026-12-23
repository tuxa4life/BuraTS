import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import '../styles/game.css'
import { useSocketActions, useTable } from '../Context/useSockets'
import { useUser } from '../Context/useUser'
import { buzz, sfx } from '../audio/sfx'
import { rememberDepartures, sweepTo as sweepCards } from '../game/flight'
import type { TableView } from '../game/presenter'
import { canAct, isBura, isTrickComplete, leadCount, legalSelection, MAX_DAVI, sortCards, teamOf } from '../game/rules'
import { useWakeLock } from '../game/useWakeLock'
import { daviWord, type Lang } from '../i18n/translations'
import { useLanguage, type LanguageContextInterface } from '../i18n/useLanguage'
import type { Game as GameState } from '../types'
import Banner from './Components/Banner'
import Chat, { type Status } from './Components/Chat'
import DaviOffer from './Components/DaviOffer'
import Deck from './Components/Deck'
import type { SeatPosition } from './Components/Fan'
import GameMenu from './Components/GameMenu'
import GameOver from './Components/GameOver'
import Hand from './Components/Hand'
import { MenuIcon } from './Components/Icons'
import NotFound from './Components/NotFound'
import PauseNotice from './Components/PauseNotice'
import Seat from './Components/Seat'
import StatusScreen, { TimedFallback } from './Components/StatusScreen'
import TopBar from './Components/TopBar'
import TurnClock from './Components/TurnClock'

// How long to keep showing "Joining…" before concluding the game isn't there.
// The connection gate in App already guarantees the socket is up, so a real
// rejoin answers in well under a second.
const JOIN_TIMEOUT_MS = 10 * 1000

const POSITIONS: SeatPosition[] = ['bottom', 'left', 'top', 'right']

const Game = () => {
    const { view, gameOver } = useTable()
    const { joinRoom, dismissGameOver, rematch } = useSocketActions()
    const { user } = useUser()
    const { t } = useLanguage()
    const { roomID } = useParams()

    // Re-attach this socket to the room on (re)mount — e.g. after a refresh —
    // so the server can clear our disconnected flag and resume.
    useEffect(() => {
        if (roomID && user) joinRoom(roomID)
    }, [roomID, user, joinRoom])

    const game = view?.game
    const mySeat = game?.players.findIndex((p) => p.id === user?.id) ?? -1

    if (gameOver) {
        return <GameOver result={gameOver} myTeam={mySeat === -1 ? undefined : teamOf(mySeat)} onRematch={rematch} onHome={dismissGameOver} />
    }

    if (!view || !game?.trump || mySeat === -1) {
        return (
            <TimedFallback
                timeoutMs={JOIN_TIMEOUT_MS}
                loading={<StatusScreen loading title={t('game.joining.title')} message={t('game.joining.message')} />}
                fallback={<NotFound title={t('game.notFound.title')} message={t('game.notFound.message')} />}
            />
        )
    }

    return <Table view={view} mySeat={mySeat} />
}

const Table = ({ view, mySeat }: { view: TableView, mySeat: number }) => {
    const { game, sweepTo } = view
    const { announcement } = useTable()
    const { playHand, offerDavi, respondDavi, leaveRoom } = useSocketActions()
    const { t, lang } = useLanguage()
    const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false)
    useWakeLock()

    const me = game.players[mySeat]!
    const trump = game.trump!
    const names = game.players.map((p) => p.username)
    const hand = useMemo(() => sortCards(me.hand, trump), [me.hand, trump])

    const lead = leadCount(game)
    const myMove = canAct(game, mySeat)
    const leading = myMove && lead === 0

    // The raw picks are kept as tapped; what counts is always re-derived from
    // the current hand and lead, so a stale pick can never be played.
    const [picked, setPicked] = useState<string[]>([])
    const selected = legalSelection(picked, hand, lead, leading)

    const toggle = (name: string) => {
        const on = !selected.includes(name)
        sfx(on ? 'select' : 'deselect')
        if (on) buzz(8)
        setPicked(on ? legalSelection([...selected, name], hand, lead, leading) : selected.filter((n) => n !== name))
    }

    const dockRef = useRef<HTMLElement>(null)
    const play = (cards: string[]) => {
        rememberDepartures(dockRef.current?.querySelectorAll<HTMLElement>('.card') ?? [])
        playHand(hand.filter((c) => cards.includes(c.name)))
        setPicked([])
    }

    const tableRef = useRef<HTMLElement>(null)
    useLayoutEffect(() => {
        const table = tableRef.current
        if (sweepTo === null || !table) return
        const position = POSITIONS[(sweepTo - mySeat + 4) % 4]
        const target = position === 'bottom'
            ? dockRef.current
            : table.querySelector<HTMLElement>(`[data-position="${position}"] [data-seat-label]`)
        sweepCards([...table.querySelectorAll<HTMLElement>('.fan .card')], target)
    }, [sweepTo, mySeat])

    const complete = isTrickComplete(game)
    const holdsBura = isBura(hand, trump)
    const canPlay = myMove && (lead > 0 ? selected.length === lead : selected.length > 0)
    const { davi } = game
    const offered = davi.pending && davi.to === mySeat && !game.paused
    const status = statusLine(game, mySeat, t, lang)

    return (
        <div className="table-screen">
            <TopBar
                us={me.points}
                them={game.players[(mySeat + 1) % 4]!.points}
                ourNames={`${names[mySeat]} & ${names[(mySeat + 2) % 4]}`}
                theirNames={`${names[(mySeat + 1) % 4]} & ${names[(mySeat + 3) % 4]}`}
                stake={game.multiplier}
                trump={trump.name}
                deckCount={game.deckCount}
            >
                <Chat currentUserID={me.id} status={status} />
                <button type="button" className="icon-button" onClick={() => setMenuOpen(true)} aria-label={t('game.menu')}><MenuIcon /></button>
            </TopBar>

            <main ref={tableRef} className="table" data-complete={complete || undefined} data-empty={lead === 0 || undefined}>
                {POSITIONS.map((position, i) => {
                    const seat = (mySeat + i) % 4
                    const player = game.players[seat]!
                    const known = complete && game.trickWinner !== undefined
                    return (
                        <Seat
                            key={player.id}
                            position={position}
                            id={player.id}
                            name={player.username}
                            picture={player.picture}
                            handCount={player.handCount}
                            cards={sortCards(player.played, trump).map((c) => c.name).join(' ')}
                            trump={trump.suite}
                            active={!complete && !game.roundOver && (davi.pending ? davi.to === seat : game.turn === seat)}
                            away={game.disconnected.includes(player.id)}
                            result={known ? (game.trickWinner === seat ? 'won' : 'lost') : undefined}
                        />
                    )
                })}
                <Deck count={game.deckCount} trump={trump.name} />
                {game.paused && (
                    <PauseNotice
                        endsAt={game.pauseEndsAt}
                        waitingFor={game.players.filter((p) => game.disconnected.includes(p.id)).map((p) => p.username)}
                    />
                )}
            </main>

            <footer ref={dockRef} className="dock" data-my-move={myMove || undefined} data-offer={offered || undefined}>
                {offered ? (
                    <DaviOffer from={names[davi.from ?? 0] ?? ''} level={davi.level} stake={game.multiplier} endsAt={game.turnEndsAt} onRespond={respondDavi} />
                ) : (
                    <>
                        <p className="dock-status" data-active={status.mine || undefined} aria-live="polite">
                            <strong>{status.main}{game.turnEndsAt !== undefined && <TurnClock key={game.turnEndsAt} endsAt={game.turnEndsAt} />}</strong>
                            {status.hint && <span>{status.hint}</span>}
                        </p>
                        <div className="dock-actions" data-shown={myMove || undefined} inert={!myMove}>
                            {game.multiplier < MAX_DAVI && (
                                <button type="button" className="button button-stake" onClick={offerDavi}>
                                    {daviWord(lang, game.multiplier + 1)} ×{game.multiplier + 1}
                                </button>
                            )}
                            {holdsBura ? (
                                <button type="button" className="button button-primary button-bura" onClick={() => play(hand.map((c) => c.name))}>{t('game.bura')}</button>
                            ) : (
                                <button type="button" className="button button-primary" disabled={!canPlay} onClick={() => play(selected)}>
                                    {t('game.play')}{canPlay ? ` ${selected.length}` : ''}
                                </button>
                            )}
                        </div>
                    </>
                )}
                <Hand cards={hand} trump={trump.suite} selected={selected} onToggle={toggle} />
                <Banner announcement={announcement} names={names} mySeat={mySeat} />
            </footer>

            {menuOpen && (
                <GameMenu
                    onClose={() => setMenuOpen(false)}
                    onStepAway={() => {
                        leaveRoom('step-away')
                        navigate('/')
                    }}
                    onQuit={() => {
                        leaveRoom('quit')
                        navigate('/')
                    }}
                />
            )}
        </div>
    )
}

// One line that always answers "what is the table waiting for?".
const statusLine = (game: GameState, mySeat: number, t: LanguageContextInterface['t'], lang: Lang): Status => {
    const { davi, trickWinner } = game
    const nameOf = (seat: number | null | undefined) => game.players[seat ?? 0]?.username ?? ''

    if (game.paused || game.roundOver) return { main: '' }
    if (isTrickComplete(game)) {
        if (trickWinner === undefined) return { main: '' }
        if (trickWinner === mySeat) return { main: t('game.youTake') }
        const partner = teamOf(trickWinner) === teamOf(mySeat)
        return { main: t(partner ? 'game.partnerTakes' : 'game.takes', { name: nameOf(trickWinner) }) }
    }
    if (davi.pending) {
        if (davi.to === mySeat) return { main: t('game.yourAnswer'), mine: true }
        return { main: t('game.waitingResponse', { name: nameOf(davi.to), word: daviWord(lang, davi.level) }) }
    }
    if (game.turn === mySeat) {
        const lead = leadCount(game)
        return { main: t('game.yourTurn'), hint: lead > 0 ? t('game.hintFollow', { count: lead }) : t('game.hintLead'), mine: true }
    }
    return { main: game.turn === null ? '' : t('game.turnOf', { name: nameOf(game.turn) }) }
}

export default Game
