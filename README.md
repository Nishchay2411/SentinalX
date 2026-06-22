# SentinalX (React + Express edition)

Same app as the Next.js version — anti-theft device tracking, live dark-themed
dashboard, real-time location over Socket.io — rebuilt as a plain **React
(Vite) frontend talking to a standalone Express API**, to match the stack
used in your other projects.

## Why two folders

Next.js bundled frontend + backend into one project. Plain React doesn't run
a server, so the backend had to become its own thing:

```
sentinalx-react/
  client/   — Vite + React + TypeScript + Tailwind (the dashboard you already saw)
  server/   — Express + TypeScript + MySQL + Socket.io (the API)
```

They run as two separate processes, on two separate ports, and talk to each
other over HTTP (+ a WebSocket for live updates).

---

## 1. Setup

### Server

```bash
cd server
npm install
cp .env.example .env
```

Fill in `.env`:
- `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME`
- `JWT_SECRET` — generate one: `openssl rand -base64 32`
- `CLIENT_URL` — leave as `http://localhost:5173` unless you change the
  client's port

Create the database:
```bash
npm run db:init
```

Run it:
```bash
npm run dev
```
→ API + Socket.io live at `http://localhost:4000`

### Client

In a second terminal:
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
→ Dashboard live at `http://localhost:5173`

Open `http://localhost:5173`, register an account, then use **"Add device"**
in the sidebar to register your first device and get a `device_token`.

### Production

```bash
# server
cd server && npm run build && npm start

# client
cd client && npm run build   # outputs static files to client/dist/
```
Serve `client/dist/` with any static host (nginx, Vercel as a static site,
Netlify, etc.) and point `VITE_API_URL` at wherever you deploy `server/` —
that one still needs a persistent Node process for Socket.io, same caveat as
the Next.js version had.

---

## 2. What changed vs. the Next.js version (and what didn't)

**Didn't change:** the database schema, every API route's behavior, the
Socket.io event names and room model, the offline-sweep logic, the entire
dashboard UI/UX (sidebar, live map, quick actions, history + replay) — all
of that carried over close to verbatim, since Next.js was already running
on React underneath.

**Did change** — the framework-specific plumbing:

| Next.js version | This version |
|---|---|
| API Routes (`app/api/**/route.ts`) | Express routers (`server/src/routes/*.ts`) |
| NextAuth.js, session cookie | Hand-rolled JWT in a httpOnly cookie (`server/src/middleware/auth.ts`) — same idea, no framework doing it for you |
| `middleware.ts` route protection | `<ProtectedRoute>` React component checking auth state client-side |
| App Router file-based routing | React Router (`client/src/App.tsx`) |
| `next/link`, `next/navigation` | `react-router-dom`'s `Link`, `useNavigate` |
| `next/dynamic(..., { ssr:false })` for Leaflet | not needed — a Vite SPA never renders on the server, so the workaround Next needed doesn't apply here |
| `next/font/google` | a `<link>` tag to Google Fonts in `index.html` |
| Custom server.js (Next + Socket.io combined) | `server/src/index.ts` (just Express + Socket.io — actually simpler without Next.js in the mix) |
| Same-origin relative `fetch("/api/...")` | `apiFetch()` helper (`client/src/lib/api.ts`) — prefixes the API's URL and sends credentials, since client and server are on different origins now |

One thing worth knowing: client-side route protection can't stop the page
from being requested the way Next's server-side middleware could — the SPA
shell always loads, then redirects to `/auth/login` once it learns you're
not signed in. That's a fundamental SPA-vs-SSR tradeoff, not a bug.

---

## 3. Project structure

```
server/
  src/
    index.ts        — entry point: HTTP server + Socket.io + offline-sweep interval
    app.ts           — Express app: middleware + route mounting
    routes/           — auth, devices, locations, commands, alerts, cron
    middleware/auth.ts — JWT verification
    lib/               — db pool, device-auth helpers, socket emit helpers, offline sweep
  db/schema.sql        — identical schema to the Next.js version
  scripts/init-db.js

client/
  src/
    main.tsx, App.tsx        — entry point + React Router setup
    context/AuthContext.tsx  — replaces NextAuth's session
    components/
      ProtectedRoute.tsx
      ui/                    — same shadcn-style primitives, untouched
      auth/                  — login/register forms
      dashboard/             — sidebar, map, quick actions, history/replay
    pages/                   — LoginPage, RegisterPage, DashboardPage, HistoryPage
    lib/api.ts               — fetch wrapper pointed at the Express server
    lib/socket-client.ts     — Socket.io client, connects cross-origin
    store/useDeviceStore.ts  — Zustand store, unchanged
```

Everything else from the original README (the documented schema extensions,
the `bcryptjs` choice, the wrong-PIN/SIM-change alert logic, the 15s polling
+ Socket.io combo) still applies exactly the same here.
