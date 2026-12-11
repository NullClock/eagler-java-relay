# 26.2 Relay

A WebSocket relay for Eaglercraft 26.2, made by o_xer.

It handles two jobs:

- `/minecraft` forwards Minecraft Java traffic.
- Default-port Java server addresses use Minecraft DNS SRV records when available, while tokens remain scoped to the address entered in the client.
- `/` handles Eaglercraft 1.8 LAN signaling. The actual world traffic stays peer-to-peer over WebRTC.

## Run it on a VPS

You need Node.js 20 or newer.

```bash
git clone https://git.eymenwsmc.site/o_xer/26.2-relay.git
cd 26.2-relay
npm ci
RELAY_PUBLIC=1 npm start
```

The relay listens on port `8787` by default. Use `ws://host:8787` locally or put it behind HTTPS and connect with `wss://relay.example.com`.

On Windows, running the Node relay automatically keeps the computer and display awake and resets the user inactivity timer every 15 seconds to prevent normal idle locking. The helper uses a zero-distance mouse input; it does not move the cursor or press keys. Normal idle behavior resumes when the relay exits. This does not unlock an already locked session or override manual locking, manual sleep, laptop-lid actions, or enforced security policies. Set `RELAY_KEEP_AWAKE=0` to disable this behavior. No permanent power-plan or lock-setting changes are made.

To run it privately, set a secret:

```bash
RELAY_PUBLIC=0 RELAY_SECRET='use-a-long-random-secret' npm start
```

Create a token for a Minecraft server:

```bash
RELAY_SECRET="$RELAY_SECRET" npm run token -- server.example.com:25565 3600
```

Create a LAN host token:

```bash
RELAY_SECRET="$RELAY_SECRET" npm run token -- --lan-host 21600
```

Do not enable `RELAY_ALLOW_PRIVATE` on a public relay.

## Standalone client

Open `http://127.0.0.1:8787/` (or the relay's LAN IP address) for the original plain panel. The React dashboard is available at `/newui`, with a live WebSocket test, shared server tokens, copy buttons, and a custom token form. The new layout adapts to phones and desktop screens. Both pages use the same relay and token endpoints.

The React website source is in `ui/panel.jsx` and `ui/panel.css`; the original panel is in `src/legacy-panel.html`. `npm start` automatically builds the React website into the self-contained `src/panel.html` before starting the relay. To build the new website on its own, run `npm run build:panel`. React is bundled locally, so the browser does not need a CDN connection.

The page also tests a WebSocket connection to `/connection-test` and provides a token form. Enter a Java server address and the relay secret to generate a token valid for that server for one hour. The secret is required to keep private relay access restricted. The WebSocket test checks transport connectivity only; it does not test a Minecraft server connection or authenticate to one.

Above the form, the page publishes 24-hour tokens for `bagelsmp.com:25565`, `xena.wtf:25565`, and `crackedpvp.club:25565`. Anyone who can access the page can use these tokens. The page checks `/preset-tokens` every minute; the server replaces the cached tokens when requested within five minutes of expiry. Tokens already copied into a client retain their original expiry. Generating tokens for other servers still requires the relay secret.

The Node relay can serve the standalone client from `http://127.0.0.1:8787/client`. This avoids browser restrictions that can block local relay connections when the HTML file is opened directly.

By default it looks for `../eaglercraft-26.2-single.html`. If that file is missing, the relay still starts with the connection test page. Set `RELAY_CLIENT_HTML` if the file is somewhere else:

```bash
RELAY_CLIENT_HTML=/absolute/path/to/client.html RELAY_PUBLIC=1 npm start
```

## Render (free public relay)

The root `render.yaml` defines a free Node web service with public access and no website or token-generation endpoints. Create a Blueprint from this repository in Render, or use `npm ci --omit=dev` as the build command and `node src/server.js` as the start command. The health check path is `/health`.

The Blueprint sets `RELAY_PUBLIC=1`, `RELAY_WEB_UI=0`, `RELAY_ALLOW_PRIVATE=0`, and `HOST=0.0.0.0`. Leave `PORT` to Render. Connect using the service's `wss://...onrender.com` address without a port or access token. Free instances can sleep after idle periods and are subject to Render's bandwidth and usage limits.

## Heroku

Deploy this repository with Heroku's Node.js buildpack. The `Procfile` starts a public, headless relay directly: `RELAY_PUBLIC=1`, `RELAY_WEB_UI=0`, `RELAY_ALLOW_PRIVATE=0`, and `HOST=0.0.0.0`. It does not build or serve either website, the standalone client, or token-generation endpoints. `/health` remains available for monitoring. The server binds to Heroku's `PORT` automatically. Do not set a fixed `PORT` config var.

Public mode does not require a relay secret or client tokens. Running `npm start` locally retains both local website UIs and your existing environment settings.

Use the app's actual Heroku hostname with `wss://` in the client, without `:8787`. Use a single web dyno because LAN rooms are stored in process memory. Active WebSockets receive a ping every 25 seconds to avoid idle proxy timeouts; dyno restarts still disconnect clients. Windows keep-awake behavior is automatically skipped on Heroku's Linux runtime.

## Docker

```bash
docker build -t eagler-relay .
docker run --rm -p 8787:8787 -e RELAY_PUBLIC=1 eagler-relay
```

## Cloudflare Worker

The default configuration deploys the `relay` Worker. On the Rohita Cloudflare
account, it is available at:

```text
wss://relay.rohita.workers.dev
```

Add the base URL to the client's relay list and choose `Both`. The client uses `/minecraft` for Java servers and the root WebSocket for LAN signaling.

Deploy it with Wrangler:

```bash
npm ci
npx wrangler login
npm run deploy
```

The root `wrangler.toml` targets the `relay` Worker. Authenticate Wrangler to
the Cloudflare account that owns `rohita.workers.dev`, then deploy from the
repository root with:

```bash
npx wrangler deploy
```

For private mode, change `RELAY_PUBLIC` to `"0"` in `wrangler.toml`, store the secret, and deploy again:

```bash
npx wrangler secret put RELAY_SECRET
npm run deploy
```

## Settings

- `RELAY_ALLOWED_ORIGINS` — comma-separated browser origins
- `RELAY_MAX_BYTES_PER_MINUTE` — byte limit for each connection
- `RELAY_MAX_LIFETIME_MS` — optional connection lifetime; `0` disables it
- `RELAY_MAX_LAN_PEERS` — maximum guests in a LAN room
- `RELAY_ICE_SERVERS` — comma-separated STUN or TURN servers; add `;username;password` for TURN
- `RELAY_ALLOW_PRIVATE` — allows private TCP targets on a trusted local relay
- `RELAY_CLIENT_HTML` — standalone client file served by the Node relay

## Checks

```bash
npm audit --omit=dev
npm test
npx wrangler deploy --dry-run
```

## License

MIT. You can use, change, and redistribute the code as long as the copyright and license notice stay with it.
