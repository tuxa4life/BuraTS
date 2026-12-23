// All settings in one place. Every one has a working default, so a server with
// no configuration at all starts and lets people play as guests.
try {
    process.loadEnvFile('.env')
} catch {
    // No .env file: the environment itself is the configuration.
}

const seconds = (name: string, fallback: number): number => {
    const value = Number(process.env[name])
    return process.env[name]?.trim() && Number.isFinite(value) && value >= 0 ? value * 1000 : fallback * 1000
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? ''

export const config = {
    port: process.env.PORT || '5000',
    dataDir: process.env.DATA_DIR || 'data',
    // Built client to serve next to the API. Skipped when it does not exist.
    clientDir: process.env.CLIENT_DIR || '../client/dist',
    googleClientId,
    // Guests are the fallback without Google and always available in development.
    allowGuests: process.env.ALLOW_GUESTS
        ? process.env.ALLOW_GUESTS === 'true'
        : !googleClientId || process.env.NODE_ENV !== 'production',

    // How long a game waits for a missing player before it ends.
    pauseMs: seconds('PAUSE_SECONDS', 120),
    // How long a lobby seat is kept for someone who dropped.
    lobbyMs: seconds('LOBBY_SECONDS', 300),
    // Thinking time per decision, 0 for no limit. A player who let it run out
    // gets the shorter one until they act again.
    turnMs: seconds('TURN_SECONDS', 60),
    idleTurnMs: seconds('IDLE_TURN_SECONDS', 15),
}
