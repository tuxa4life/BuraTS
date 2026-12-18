import { useSyncExternalStore } from 'react'
import { loadStoredSwitch, saveStoredSwitch } from '../utils/storage'

// Sound and vibration switches. They live outside React because the audio code
// reads them from socket handlers; components subscribe through useSwitch.
type Key = 'sound' | 'haptics'

const values: Record<Key, boolean> = { sound: loadStoredSwitch('sound'), haptics: loadStoredSwitch('haptics') }
const listeners = new Set<() => void>()

export const isOn = (key: Key): boolean => values[key]

export const setSwitch = (key: Key, on: boolean) => {
    values[key] = on
    saveStoredSwitch(key, on)
    listeners.forEach((notify) => notify())
}

const subscribe = (notify: () => void) => {
    listeners.add(notify)
    return () => {
        listeners.delete(notify)
    }
}

export const useSwitch = (key: Key): boolean => useSyncExternalStore(subscribe, () => values[key])

// iOS Safari has no vibration API, so the switch is hidden there.
export const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
