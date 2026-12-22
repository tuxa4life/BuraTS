import { saveTabUser } from '../utils/storage'

// Development only. A link carrying ?testUser=Name gives the tab it opens its own
// user, so a single browser can seat a whole table without four Google accounts.
// Every use is behind import.meta.env.DEV, which drops all of this from builds.

const NAMES = ['Ana', 'Beka', 'Dato', 'Eka', 'Gio', 'Keti', 'Lasha', 'Nino']

export const testUserURL = (path: string, name: string): string => `${path}?testUser=${encodeURIComponent(name)}`

export const nextTestName = (taken: string[]): string => NAMES.find((name) => !taken.includes(name)) ?? 'Test'

// Runs before the first render. The parameter is removed again so that a reload
// keeps the same user instead of creating another one.
export const adoptTestUser = () => {
    const url = new URL(window.location.href)
    const username = url.searchParams.get('testUser')?.trim()
    if (!username) return

    saveTabUser({ id: `test-${Math.random().toString(36).slice(2, 12)}`, username, picture: '' })
    url.searchParams.delete('testUser')
    window.history.replaceState(null, '', url)
}
