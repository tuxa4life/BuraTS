# Deploying to a VPS

Any small Linux server works (1 GB of memory is enough). It needs Docker with the compose plugin and open ports 80 and 443.

1. Install Docker if it is missing: `curl -fsSL https://get.docker.com | sh`
2. Get the code: `git clone https://github.com/tuxa4life/BuraTS.git && cd BuraTS`
3. Create the settings: `cp .env.example .env`, then set `DOMAIN`.
   - With a domain: point its A record to the server's IP address first.
   - Without one: use the IP address with dashes and `.sslip.io`, for example `203-0-113-7.sslip.io`. It needs no registration.
4. Start it: `docker compose up -d --build`
5. Check it: `curl https://YOUR_DOMAIN/health` answers `{"ok":true}`. The first certificate can take a minute.

Open `https://YOUR_DOMAIN` and send that link to your friends. They enter a name and play.

## Google sign-in (optional)

Create an OAuth client ID of type *Web application* at https://console.cloud.google.com/apis/credentials, with `https://YOUR_DOMAIN` as an authorized JavaScript origin. Put it in `.env` as `GOOGLE_CLIENT_ID` and run step 4 again. Guests are then switched off unless `ALLOW_GUESTS=true`.

## Afterwards

| Task | Command |
| --- | --- |
| Update | `git pull && docker compose up -d --build` (running games continue) |
| Logs | `docker compose logs -f bura` |
| Stop | `docker compose down` |

Running games and the key that signs sessions live in the `bura-data` volume. `docker compose down -v` deletes them, which signs everyone out.

Run only one copy of the `bura` container: the games live in its memory.
