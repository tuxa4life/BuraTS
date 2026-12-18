import { isOn } from './settings'
import { voices, type Out, type Voice } from './voices'

let out: Out | null = null

const AudioCtor = (): typeof AudioContext | undefined =>
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

// Browsers only allow audio after a user gesture, and iOS suspends it again
// after calls or app switches. So every gesture creates or revives the context.
const unlock = () => {
    if (!isOn('sound')) return
    if (!out) {
        const Ctor = AudioCtor()
        if (!Ctor) return
        const ctx = new Ctor()
        const master = ctx.createGain()
        master.gain.value = 0.7
        // Catches stacked sounds (five cards plus a chord) before they clip.
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -10
        limiter.ratio.value = 8
        limiter.attack.value = 0.002
        master.connect(limiter).connect(ctx.destination)
        out = { ctx, to: master }
    }
    const ctx = out.ctx as AudioContext
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
}

for (const gesture of ['pointerdown', 'touchend', 'click', 'keydown']) {
    window.addEventListener(gesture, unlock, { capture: true, passive: true })
}

type Rest<K extends Voice> = (typeof voices)[K] extends (out: Out, t: number, ...rest: infer R) => void ? R : never

// Plays a sound now. Silent while muted, before the first gesture, or while the
// tab is in the background.
export const sfx = <K extends Voice>(name: K, ...rest: Rest<K>) => {
    if (!isOn('sound') || document.hidden) return
    if (!out || out.ctx.state !== 'running') return
    ;(voices[name] as (out: Out, t: number, ...rest: unknown[]) => void)(out, out.ctx.currentTime + 0.01, ...rest)
}

export const buzz = (pattern: number | number[]) => {
    if (isOn('haptics') && !document.hidden) navigator.vibrate?.(pattern)
}
