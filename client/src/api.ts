import type { User } from './types'

// In production the server also serves this page, so both share one address.
export const SERVER_URL: string = import.meta.env.VITE_RENDER_URL
    || (import.meta.env.DEV ? `http://${window.location.hostname}:5000` : window.location.origin)

export type ServerConfig = { googleClientId: string, allowGuests: boolean }

const request = async <T>(path: string, body?: object): Promise<T> => {
    const response = await fetch(SERVER_URL + path, body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })
    if (!response.ok) throw new Error(`${path} answered ${response.status}`)
    return response.json()
}

export const fetchConfig = () => request<ServerConfig>('/api/config')
export const signInAsGuest = (name: string) => request<User>('/api/auth/guest', { name })
export const signInWithGoogle = (credential: string) => request<User>('/api/auth/google', { credential })
