import type { Announcement } from '../../Context/useSockets'
import { useLanguage } from '../../i18n/useLanguage'
import { teamOf } from '../../game/rules'

// A round result. It covers the dock, because the hand below is dead by then while
// the cards on the table are what everyone is looking at. Trick wins are not
// announced here: the winning cards are already highlighted.
const Banner = ({ announcement, names, mySeat }: { announcement: Announcement | null, names: string[], mySeat: number }) => {
    const { t } = useLanguage()
    if (!announcement) return null

    const { id, text, notice } = announcement
    if (notice?.key === 'trick') return null

    // A server that is one version behind only sends prose.
    if (!notice) return <div key={id} className="banner" role="status"><strong>{text}</strong></div>

    if (notice.key === 'draw') {
        return (
            <div key={id} className="banner" role="status">
                <strong>{t('game.roundDraw')}</strong>
                <span>{t('game.tally', { us: notice.tally[0], them: notice.tally[1] })}</span>
            </div>
        )
    }

    const won = notice.team === teamOf(mySeat)
    const outcome = won ? t('game.roundWon') : t('game.roundLost')

    return (
        <div key={id} className="banner" data-kind={notice.key} data-won={won || undefined} role="status">
            {notice.key === 'bura' && <span className="banner-shout">{t('game.bura')}</span>}
            {notice.key === 'bura' && <span>{names[notice.player]}</span>}
            {notice.key === 'declined' && <span>{t('game.declined', { name: names[notice.player] ?? '' })}</span>}
            <strong>{outcome} <b className="banner-score">{t('game.scored', { stake: notice.stake })}</b></strong>
            {notice.key === 'round' && (
                <span>{t('game.tally', { us: notice.tally[teamOf(mySeat)]!, them: notice.tally[1 - teamOf(mySeat)]! })}</span>
            )}
        </div>
    )
}

export default Banner
