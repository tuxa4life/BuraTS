import type { User } from '../types'
import type { Lang } from '../i18n/translations'

// In development a tab can hold a test user of its own (see src/dev/testUsers.ts).
// It takes precedence over the account that all tabs share.
const tabHasUser = (): boolean => import.meta.env.DEV && sessionStorage.getItem('user') !== null
const userStore = (): Storage => (tabHasUser() ? sessionStorage : localStorage)

export const saveTabUser = (user: User): void => {
    sessionStorage.setItem('user', JSON.stringify(user))
}

// Single safe accessor for the persisted user. A corrupted entry must never
// crash the app — it is dropped and treated as logged out.
export const loadStoredUser = (): User | null => {
    try {
        const raw = userStore().getItem('user')
        const user = raw ? JSON.parse(raw) as User : null
        // Sessions from before the server issued tokens have to sign in again.
        return user?.token ? user : null
    } catch {
        userStore().removeItem('user')
        return null
    }
}

export const saveStoredUser = (user: User): void => {
    localStorage.setItem('user', JSON.stringify(user))
}

export const clearStoredUser = (): void => {
    userStore().removeItem('user')
}

// The persisted UI language. Returns null when the user has never chosen one,
// so the provider can fall back to browser detection on first visit. A bad
// value is dropped rather than trusted.
export const loadStoredLang = (): Lang | null => {
    const raw = localStorage.getItem('lang')
    return raw === 'en' || raw === 'ka' ? raw : null
}

export const saveStoredLang = (lang: Lang): void => {
    localStorage.setItem('lang', lang)
}

// On/off preferences (sound, vibration). Anything but an explicit 'off' is on.
export const loadStoredSwitch = (key: 'sound' | 'haptics'): boolean => localStorage.getItem(key) !== 'off'

export const saveStoredSwitch = (key: 'sound' | 'haptics', on: boolean): void => {
    localStorage.setItem(key, on ? 'on' : 'off')
}
