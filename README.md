# BuraTS

Online multiplayer **Bura** — 2v2 teams, 36-card deck.

## Stack

- **client/** — React 19 + TypeScript + Vite, socket.io-client, Google sign-in (`@react-oauth/google`)
- **server/** — Node + TypeScript, Express + Socket.IO. All game rules are enforced server-side; clients only ever receive their own hand and counts for everything hidden.

## Running locally

### Server

```sh
cd server
npm install
npm run dev        # nodemon + tsx on port 5000 (override with PORT)
```

`nodemon` restarts the server on every change to its code, which ends running games.

The server console accepts commands (`help`, `clients`, `rooms`, `<roomID>`, `clear`, `exit`).

### Client

```sh
cd client
npm install
cp .env.example .env   # fill in your values
npm run dev            # add `-- --host` to open it from phones on the same network
```

### Test users

In development (`npm run dev`) one browser can seat a whole table. In a lobby, click **Add test user in new tab** until all four seats are taken; every tab is signed in as its own user and stays that user across reloads. Ctrl or Cmd click opens the tabs in the background. The sign-in page also offers a test user, so no Google client ID is needed. None of this exists in production builds.

Environment variables (see [client/.env.example](client/.env.example)):

| Variable | Purpose |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID used by the login button |
| `VITE_RENDER_URL` | Socket.IO server URL (defaults to port 5000 on the host that serves the page) |

## Tests

```sh
cd server
npm test           # vitest — game rules, winner determination, davi, state views
```

## Gameplay notes

- Rooms hold exactly 4 players in two teams; partners sit across (seats 0 & 2 vs 1 & 3).
- A round's winning team scores the current multiplier; first team to **11 points** wins the game.
- **Bura**: five trump cards played at once instantly wins the round.
- **Davi**: the player on turn may offer to raise the stake before playing; the challenged player accepts, declines (forfeits at the current stake) or challenges back. Levels use the traditional words (davi, se, chari, … yazdahi).
- A finished trick stays on the table for 3 seconds, plus half a second for every card beyond the first.
- If a player disconnects (or leaves) mid-game the game pauses for 2 minutes; if they don't return, the game is aborted.

## Client notes

- The table sizes its cards with CSS container units, so four hands of five fit from 320 px wide phones up to desktops, in both orientations. The rules are at the top of `client/src/styles/game.css`.
- Cards are drawn in the DOM (`Card.tsx`, `card.css`); only the J, Q and K figures are an image.
- Sound effects are synthesised with Web Audio (`client/src/audio/voices.ts`), so there are no audio files. Sound and vibration can be switched off in the game menu.
- Keys `1` to `5` pick cards.

## Production build

```sh
cd server && npm run build && npm start   # compiles to dist/
cd client && npm run build                # static bundle in dist/
```
