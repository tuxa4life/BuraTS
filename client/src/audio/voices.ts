// Every sound is synthesised, so there are no audio files to download or wait
// for. Two sources cover all of it: filtered noise for paper (cards on cloth)
// and a plucked string for notes, tuned like a panduri, the Georgian lute.
//
// Voices only schedule nodes on the context they are given, which lets the same
// code render into an OfflineAudioContext for checking levels.

export type Out = { ctx: BaseAudioContext, to: AudioNode }

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()
const noise = (ctx: BaseAudioContext): AudioBuffer => {
    let buffer = noiseCache.get(ctx)
    if (!buffer) {
        buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        noiseCache.set(ctx, buffer)
    }
    return buffer
}

const envelope = (ctx: BaseAudioContext, to: AudioNode, at: number, peak: number, attack: number, decay: number): GainNode => {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    gain.connect(to)
    return gain
}

type Puff = { peak: number, attack: number, decay: number, from: number, to?: number, q?: number, type?: BiquadFilterType }

// A burst of filtered noise: the body of every paper sound.
const puff = ({ ctx, to }: Out, at: number, p: Puff) => {
    const source = ctx.createBufferSource()
    source.buffer = noise(ctx)
    const filter = ctx.createBiquadFilter()
    filter.type = p.type ?? 'bandpass'
    filter.Q.value = p.q ?? 0.8
    filter.frequency.setValueAtTime(p.from, at)
    if (p.to) filter.frequency.exponentialRampToValueAtTime(p.to, at + p.attack + p.decay)
    source.connect(filter).connect(envelope(ctx, to, at, p.peak, p.attack, p.decay))
    source.start(at, Math.random() * 0.5, p.attack + p.decay + 0.02)
}

const thump = ({ ctx, to }: Out, at: number, peak: number, from = 150, decay = 0.09) => {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(from * 0.45, at + decay)
    osc.connect(envelope(ctx, to, at, peak, 0.003, decay))
    osc.start(at)
    osc.stop(at + decay + 0.05)
}

// Plucked string (Karplus-Strong): a noise-filled delay line that loses its
// high end as it repeats. Rendered once per pitch and cached.
const strings = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()
const string = (ctx: BaseAudioContext, hz: number): AudioBuffer => {
    let cache = strings.get(ctx)
    if (!cache) strings.set(ctx, (cache = new Map()))
    const cached = cache.get(hz)
    if (cached) return cached

    const length = Math.floor(ctx.sampleRate * 1.1)
    const period = Math.round(ctx.sampleRate / hz)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let previous = 0
    for (let i = 0; i < period; i++) {
        previous = previous * 0.45 + (Math.random() * 2 - 1) * 0.55
        data[i] = previous
    }
    for (let i = period; i < length; i++) data[i] = 0.4975 * (data[i - period]! + data[i - period + 1]!)
    for (let i = length - 2000; i < length; i++) data[i]! *= (length - i) / 2000
    cache.set(hz, buffer)
    return buffer
}

const pluck = ({ ctx, to }: Out, at: number, hz: number, peak = 0.5) => {
    const source = ctx.createBufferSource()
    source.buffer = string(ctx, hz)
    const gain = ctx.createGain()
    gain.gain.value = peak
    source.connect(gain).connect(to)
    source.start(at)
}

const strum = (out: Out, at: number, notes: number[], peak: number, spread = 0.028) =>
    notes.forEach((hz, i) => pluck(out, at + i * spread, hz, peak))

// G major-ish set. The stacked fourth-and-fifth chord (G, C, D) is the
// sound of Georgian three-part singing; it resolves to the open fifth.
const G3 = 196, C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33, G5 = 783.99

export const voices = {
    select: (out: Out, t: number) => puff(out, t, { peak: 0.7, attack: 0.002, decay: 0.045, from: 3200, q: 1.4 }),
    deselect: (out: Out, t: number) => puff(out, t, { peak: 0.55, attack: 0.002, decay: 0.05, from: 1700, q: 1.2 }),

    // Cards landing on cloth, one per card.
    play: (out: Out, t: number, cards: number, gap: number) => {
        for (let i = 0; i < cards; i++) {
            const at = t + 0.13 + i * gap
            puff(out, at - 0.09, { peak: 0.1, attack: 0.06, decay: 0.05, from: 900, to: 2600 })
            puff(out, at, { peak: 1, attack: 0.002, decay: 0.055, from: 2100 + Math.random() * 500, q: 0.6 })
            thump(out, at, 0.5)
        }
    },
    deal: (out: Out, t: number, cards: number, gap: number) => {
        for (let i = 0; i < cards; i++) puff(out, t + i * gap, { peak: 0.75, attack: 0.035, decay: 0.09, from: 1400, to: 4200, q: 0.9 })
    },
    // Two packets riffled together, then squared off.
    shuffle: (out: Out, t: number) => {
        for (let i = 0; i < 22; i++) {
            const p = i / 21
            puff(out, t + 0.5 * p ** 0.8 + Math.random() * 0.006, { peak: 0.16 + 0.2 * p, attack: 0.001, decay: 0.022, from: 2400 + Math.random() * 1400, q: 1.2 })
        }
        puff(out, t + 0.62, { peak: 0.5, attack: 0.002, decay: 0.05, from: 1500 })
        thump(out, t + 0.62, 0.3, 170)
    },
    sweep: (out: Out, t: number, mine: boolean) => {
        puff(out, t, { peak: 0.9, attack: 0.16, decay: 0.2, from: 700, to: mine ? 3600 : 420, q: 0.7 })
        if (mine) strum(out, t + 0.26, [G4, D5], 0.26, 0.05)
    },

    turn: (out: Out, t: number) => strum(out, t, [D4, G4], 0.5, 0.09),
    // Each raise climbs a step, so a long exchange audibly tightens.
    davi: (out: Out, t: number, level: number) => {
        const lift = 2 ** (Math.min(level, 11) / 14)
        thump(out, t, 0.6, 120, 0.16)
        strum(out, t, [G3 * lift, D4 * lift, F4 * lift], 0.42, 0.05)
    },
    accept: (out: Out, t: number) => {
        thump(out, t, 0.7, 130, 0.12)
        strum(out, t + 0.04, [G3, D4, G4], 0.4)
    },

    roundWon: (out: Out, t: number) => {
        strum(out, t, [G3, C4, D4], 0.4)
        strum(out, t + 0.26, [G3, D4, G4, B4], 0.42)
    },
    roundLost: (out: Out, t: number) => {
        strum(out, t, [F4, D4], 0.36, 0.06)
        strum(out, t + 0.28, [E4 / 2, G3], 0.36, 0.06)
    },
    draw: (out: Out, t: number) => strum(out, t, [G3, C4, D4], 0.38, 0.06),
    bura: (out: Out, t: number) => {
        for (let i = 0; i < 5; i++) {
            puff(out, t + i * 0.055, { peak: 0.8, attack: 0.002, decay: 0.06, from: 2000, q: 0.6 })
            thump(out, t + i * 0.055, 0.6)
        }
        strum(out, t + 0.34, [G3, C4, D4], 0.42)
        strum(out, t + 0.6, [C4, F4, G4], 0.42)
        strum(out, t + 0.86, [G3, D4, G4, B4, D5, G5], 0.44, 0.035)
    },
    gameWon: (out: Out, t: number) => {
        ;[G4, A4, B4, D5].forEach((hz, i) => pluck(out, t + i * 0.13, hz, 0.42))
        strum(out, t + 0.56, [G3, C4, D4, G4], 0.4)
        strum(out, t + 0.92, [G3, D4, G4, B4, D5, G5], 0.42, 0.04)
    },
    gameLost: (out: Out, t: number) => {
        ;[D5, C5, A4, F4].forEach((hz, i) => pluck(out, t + i * 0.17, hz, 0.36))
        strum(out, t + 0.74, [G3, D4], 0.4, 0.06)
    },

    chat: (out: Out, t: number) => strum(out, t, [B4, D5], 0.3, 0.06),
    // Two dull knocks. The noise carries them on phone speakers, which cannot
    // reproduce the low thump.
    refuse: (out: Out, t: number) => {
        for (const [delay, hz] of [[0, 620], [0.1, 480]] as const) {
            puff(out, t + delay, { peak: 2, attack: 0.002, decay: 0.06, from: hz, q: 1.6 })
            thump(out, t + delay, 0.5, 110, 0.08)
        }
    },
    pause: (out: Out, t: number) => strum(out, t, [D4, G3], 0.34, 0.14),
    resume: (out: Out, t: number) => strum(out, t, [G3, D4], 0.34, 0.1),
}

export type Voice = keyof typeof voices
