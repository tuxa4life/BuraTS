// Room IDs are chosen by players and may contain characters that mean something
// in a URL ("a/b", "50%", "#1"), so they are always encoded on the way in.
// React Router decodes them again in useParams.
export const lobbyPath = (roomID: string): string => `/lobby/${encodeURIComponent(roomID)}`
export const gamePath = (roomID: string): string => `/game/${encodeURIComponent(roomID)}`
