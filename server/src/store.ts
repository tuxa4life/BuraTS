import { randomBytes } from 'crypto'
import fs from 'fs'
import path from 'path'
import type { Room } from '../types.js'

// Keeps running games across restarts and deploys. One small JSON file is
// enough: there is a single server process and only a handful of rooms.
export const createStore = (dir: string) => {
    fs.mkdirSync(dir, { recursive: true })
    const roomsFile = path.join(dir, 'rooms.json')
    const secretFile = path.join(dir, 'secret')

    // Signs the sessions. Created once, then kept, so people stay signed in.
    const secret = (): string => {
        if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, randomBytes(32).toString('hex'), { mode: 0o600 })
        return fs.readFileSync(secretFile, 'utf8').trim()
    }

    // Written to a second file first: a crash halfway never damages the last save.
    const saveNow = (rooms: Record<string, Room>) => {
        try {
            fs.writeFileSync(`${roomsFile}.tmp`, JSON.stringify(Object.values(rooms)))
            fs.renameSync(`${roomsFile}.tmp`, roomsFile)
        } catch (error) {
            console.error('Could not save the rooms:', error)
        }
    }

    let timer: NodeJS.Timeout | undefined
    const save = (rooms: Record<string, Room>) => {
        timer ??= setTimeout(() => {
            timer = undefined
            saveNow(rooms)
        }, 200)
    }

    const load = (): Room[] => {
        if (!fs.existsSync(roomsFile)) return []
        try {
            const saved = JSON.parse(fs.readFileSync(roomsFile, 'utf8')) as Room[]
            return saved.filter((room) => typeof room?.id === 'string' && Array.isArray(room.players))
        } catch (error) {
            console.error('The saved rooms are unreadable, starting empty:', error)
            fs.renameSync(roomsFile, `${roomsFile}.bad`)
            return []
        }
    }

    return { secret, save, saveNow, load }
}
