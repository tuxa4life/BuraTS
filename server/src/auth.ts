import { createHmac, randomBytes, timingSafeEqual } from 'crypto'
import { OAuth2Client } from 'google-auth-library'

// Sessions are signed tokens, so nothing has to be stored about them. The user
// ID is public (it is in every room list); only the signature proves who you are.
export type User = { id: string, username: string, picture: string }

const SESSION_MS = 180 * 24 * 60 * 60 * 1000

export const cleanName = (name: unknown): string =>
    typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 40) : ''

export const createAuth = (secret: string, googleClientId: string) => {
    const google = new OAuth2Client()
    const sign = (body: string) => createHmac('sha256', secret).update(body).digest()

    const issue = (user: User) => {
        const body = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + SESSION_MS })).toString('base64url')
        return { ...user, token: `${body}.${sign(body).toString('base64url')}` }
    }

    const verify = (token: unknown): User | null => {
        if (typeof token !== 'string' || token.length > 4000) return null
        const [body, signature] = token.split('.')
        if (!body || !signature) return null
        const given = Buffer.from(signature, 'base64url')
        const expected = sign(body)
        if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
        const { id, username, picture, exp } = JSON.parse(Buffer.from(body, 'base64url').toString())
        return exp > Date.now() ? { id, username, picture } : null
    }

    const guest = (name: string) => issue({ id: `guest-${randomBytes(9).toString('base64url')}`, username: name, picture: '' })

    // Throws when Google did not sign the credential for this very app.
    const fromGoogle = async (credential: string) => {
        const ticket = await google.verifyIdToken({ idToken: credential, audience: googleClientId })
        const data = ticket.getPayload()
        if (!data) throw new Error('Empty Google payload')
        // The Google account number is personal, so players only see a hash of it.
        const id = `google-${sign(`google:${data.sub}`).toString('base64url').slice(0, 16)}`
        return issue({ id, username: cleanName(data.name) || 'Player', picture: data.picture ?? '' })
    }

    return { issue, verify, guest, fromGoogle }
}
