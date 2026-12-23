import { signInAsGuest } from '../api'
import { saveTabUser } from '../utils/storage'

// Development only. A link carrying ?testUser=Name gives the tab it opens its own
// guest user, so a single browser can seat a whole table. Every use is behind
// import.meta.env.DEV, which drops all of this from builds.

const NAMES = ['Ana', 'Beka', 'Dato', 'Eka', 'Gio', 'Keti', 'Lasha', 'Nino']

export const testUserURL = (path: string, name: string): string => `${path}?testUser=${encodeURIComponent(name)}`

export const nextTestName = (taken: string[]): string => NAMES.find((name) => !taken.includes(name)) ?? 'Test'

// Runs before the first render. The parameter is removed again so that a reload
// keeps the same user instead of creating another one.
export const adoptTestUser = async () => {
    const url = new URL(window.location.href)
    const name = url.searchParams.get('testUser')?.trim()
    if (!name) return

    try {
        saveTabUser(await signInAsGuest(name))
    } catch (error) {
        console.error('Could not create a test user. Is the server running?', error)
    }
    url.searchParams.delete('testUser')
    window.history.replaceState(null, '', url)
}
