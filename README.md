# AMC Player Dashboard

A member-only SvelteKit app for ASEAN Motor Club players. It shows the same
read-only player data already available from in-game commands (bank,
deliveries, jobs, gov record) in a browser. The foundation release ships the
Discord sign-in, the authenticated shell and the overview page; feature pages
arrive in later releases.

This app uses SSR (`@sveltejs/adapter-node`) on purpose: the backend JWT lives
in a signed, `HttpOnly` cookie and is forwarded to the backend as a Bearer
header by the server. It never reaches browser JavaScript. The Discord client
secret stays in `amc-backend`'s agenix env; it is deliberately absent here.

## Prerequisites

- Node.js 22.13 or newer (`package.json` requires `>=22`).
- pnpm 12. Install it from <https://pnpm.io/installation> — the current
  documented npm path is `npx get-pnpm`; Windows contributors should use the
  npm-based install on that page rather than the standalone script. The
  `packageManager` field pins the exact pnpm version, so no Corepack wrapper is
  needed.
- A reachable `amc-backend` implementing the auth and dashboard endpoints
  below. Until those endpoints exist the app still renders, but sign-in is
  unavailable.

## Setup

```sh
git clone https://github.com/ASEAN-Motor-Club/amc-dashboard.git
cd amc-dashboard
pnpm install
cp .env.example .env
# Set SESSION_SECRET to a long random string, then:
pnpm dev
```

The app runs at `http://localhost:5173` by default. Set `DASHBOARD_PUBLIC_URL`
to an `http://` origin for local development so cookies are not marked
`Secure`; a `https://` origin marks them `Secure`.

## Environment variables

| Name                   | Example                                | Purpose                                                                                           |
| ---------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `PUBLIC_API_BASE`      | `https://api.aseanmotorclub.com/api`   | Backend base URL (no trailing slash). All fetches append `/auth/...` or `/dashboard/...`.         |
| `DASHBOARD_PUBLIC_URL` | `https://dashboard.aseanmotorclub.com` | Public origin of this app. Its scheme decides the `Secure` cookie flag.                           |
| `SESSION_SECRET`       | (long random string)                   | Server-only HMAC key for state and session cookies. Required — auth routes return 503 without it. |
| `DASHBOARD_GUILD_ID`   | `1341775494026231859`                  | Guild whose members may sign in; membership itself is asserted by the backend JWT.                |

Copy `.env.example` and edit it. Never commit a real `SESSION_SECRET` or a
Discord client secret to this repo.

## Scripts

| Script           | What it does                                                            |
| ---------------- | ----------------------------------------------------------------------- |
| `pnpm dev`       | Vite dev server with SSR.                                               |
| `pnpm build`     | Production build via `adapter-node` (output in `build/`).               |
| `pnpm preview`   | Preview a built app locally.                                            |
| `pnpm check`     | `svelte-kit sync` + `svelte-check` for Svelte/TypeScript diagnostics.   |
| `pnpm format`    | Prettier write pass over source, config and markdown.                   |
| `pnpm lint`      | Prettier check + ESLint (fails on unformatted files).                   |
| `pnpm test`      | All Vitest projects: `unit`, browser `comp`, and `inte`.                |
| `pnpm test:unit` | Pure Node unit tests only.                                              |
| `pnpm test:comp` | Browser component tests only (needs the Chromium headless shell).       |
| `pnpm test:inte` | Playwright integration tests only (spawns a dev server + mock backend). |

First-time browser tests need the headless shell:

```sh
pnpm exec playwright install chromium --only-shell
```

## Sign-in flow

1. `GET /auth/login?next=<local path>` fetches `GET /auth/discord/config` from
   the backend, stores a short-lived signed state cookie and redirects to
   Discord's authorize endpoint with `scope=identify guilds`.
2. `GET /auth/callback` verifies the state, exchanges the code via
   `POST /auth/discord/token`, then sets a signed session cookie and redirects
   to the validated local `next` (default `/dashboard`).
3. Every failure — missing state, `?error=`, failed exchange — collapses to one
   generic `/?auth=failed` bounce. Provider error text is logged server-side
   only and never reflected into the page.
4. `POST /auth/logout` (or `GET`) clears the session cookie.

The `(app)` route group guards `/dashboard/*`: an unauthenticated visitor is
redirected to login with a local `next` query. Future feature routes belong at
`/dashboard/bank`, `/dashboard/deliveries`, `/dashboard/jobs`,
`/dashboard/gov` and `/dashboard/commands`; the `(app)/[...path]` catch-all is
less specific than those static routes and does not shadow them.

## Backend contract used here

- `GET /api/auth/discord/config` → `{ client_id, redirect_uri, scopes }`
- `POST /api/auth/discord/token` with `{ code, redirect_uri? }` →
  `{ session_token, player?, discord_user? }`. The JWT claims include `member`.
- `GET /api/dashboard/me` with `Authorization: Bearer <session_token>` →
  `{ player_id, discord_name, verified, member, characters: [{ id, name, last_online }] }`.
  No token → 401; linked player missing → 403 `not_linked`; non-member → 403
  `not_member`.

The browser never sends a player id or Discord id; identity comes solely from
the JWT in the cookie.

## Tests

- `unit` — signed cookie round trips, tamper/expiry rejection, `next`
  open-redirect guard, cookie attributes and API error mapping.
- `comp` — browser-rendered component assertions (rendered links counted
  against props, not screenshots).
- `inte` — Playwright flows against a spawned dev server and an in-process mock
  backend: login happy path (`AUTH-W-05`), bad state / `access_denied`
  generic bounce (`AUTH-W-06`), unauthenticated guard redirect (`AUTH-W-07`),
  and a 390 px CDP structural overflow check.

Fixtures and helpers live in `src/test/`. They use synthetic ids only and mock
the backend; tests never call the real API.

## Deployment

Build with `pnpm build` and run `build/index.js` behind a TLS-terminating
reverse proxy with the four env vars above set. The redirect URI advertised by
the backend must be registered byte-for-byte on the club Discord app.
