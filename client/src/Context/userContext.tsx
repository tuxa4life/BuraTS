import { useCallback, useMemo, useState } from 'react'
import { useSocketActions } from './useSockets'
import type { User } from '../types'
import { clearStoredUser, loadStoredUser, saveStoredUser } from '../utils/storage'
import { UserContext } from './useUser'

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
    const { registerOnSockets } = useSocketActions()
    const [user, setUserState] = useState<User | null>(loadStoredUser)

    const setUser = useCallback((next: User) => {
        saveStoredUser(next)
        registerOnSockets(next)
        setUserState(next)
    }, [registerOnSockets])

    // The login guard in App redirects as soon as the user is gone.
    const logOut = useCallback(() => {
        clearStoredUser()
        setUserState(null)
    }, [])

    const value = useMemo(() => ({ user, isLoggedIn: !!user, setUser, logOut }), [user, setUser, logOut])

    return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}
