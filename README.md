# Shortly

A full-stack URL shortener with click analytics, built by **Sujal Kathait**.

- **Live App:** https://get-shortly.vercel.app/
- **GitHub:** https://github.com/Sujalkathait/shortly

The project is split into two separate apps in one repo:
- **`frontend/`** — Next.js (App Router) dashboard (`localhost:3000`)
- **`backend/`** — Node.js REST & GraphQL API (`localhost:4000`)

The browser only talks to `frontend/` (`/api/*`, `/graphql`, `/:code`). Next.js proxies those requests server-side to `BACKEND_URL` so the real backend URL stays hidden from users and browser DevTools.

---

## Why I Built It Like This

Originally everything was mixed together in a single app, and the backend routes had SQL, validation, and HTTP logic in the same file. I split it into `frontend/` and `backend/` and organized the backend with **SOLID principles** (`db/` and `cache/` adapters → `repository` → `service` → `routes`) so changing the database, cache, or frontend doesn't break the rest of the code.

In short:
- Local dev & tests use **SQLite** (built into Node.js 22.5+, zero setup).
- Production uses **Neon Postgres** (set `DATABASE_URL`, tables auto-create).
- **Upstash Redis** is optional for caching redirects (if it's off or fails, redirects still work from the DB).

---

## Problems I Ran Into & Fixed

These are real bugs that showed up while building and deploying this project:

1. **`graphql` was installed in `frontend/` instead of `backend/`**
   - Running `npm test` failed with `ERR_MODULE_NOT_FOUND: Cannot find package 'graphql'`.
   - Moved `graphql` into `backend/package.json` where it is actually used.

2. **SQLite default path broke on Windows**
   - `new URL('../data/shortly.db', import.meta.url).pathname` leaves a leading `/C:/...` on Windows.
   - Switched to `fileURLToPath(...)` in `backend/src/db/index.js`.

3. **Login / Sign Up inputs looked broken (no box, icons touching text, eye icon wrapped below)**
   - Found a CSS typo in `globals.css`: `.icon-btn.field` instead of `.field`. Every form input lost its border, background, flex layout, and spacing.
   - Restored `.field` and cleaned up the color palette using the **60-30-10 rule** (neutral canvas 60%, cards/inputs/borders 30%, single teal accent 10%).

4. **React duplicate key error (`Unknown · Unknown`)**
   - In `DashboardPage.jsx`, recent clicks used `key={where}` (`browser · os`). When two clicks came from the same browser/OS, React warned about duplicate keys.
   - Changed the key to include timestamp and index (and fixed `TrendChart.jsx` grid keys from `key={v}` to `key={i}`).

5. **Opening the Render URL showed `404 Not found`**
   - `https://shortly-05ri.onrender.com/api/health` returned `200 OK`, but `/` had no handler.
   - Added a simple `GET /` JSON status response in `backend/src/http/router.js`.

6. **Backend Render URL showed up in the UI & browser Network tab**
   - `Create Short URL` showed `shortly-05ri.onrender.com/` as the alias prefix because the browser called Render directly with `NEXT_PUBLIC_API_URL`.
   - Added Next.js server-side proxy routes (`frontend/src/app/api/[...path]/route.js`, `graphql/route.js`, `[code]/route.js`) reading a **server-only** `BACKEND_URL` env var. Now short links use the frontend domain and Render is never exposed to the browser.

7. **Next.js floating `N` badge in bottom-left corner**
   - Turned it off via `devIndicators: false` in `frontend/next.config.mjs`.

8. **Demo user & fake seed data**
   - Removed the 1-click demo account, `demoSeed.js`, and all fake frontend seed data so every new user starts with a clean empty account and real analytics. Also added proper **Back** and **Exit** buttons on Sign Up, Forgot Password, Create Link, and Settings.

---

## Features

- Create short links with random 7-char codes or custom aliases (`3–24` chars)
- Fast `302` redirects (`GET /:code`) with optional preview page before leaving
- Real click tracking: 7/14/30-day trends, growth %, hourly/weekday charts, browser, OS, and referrer breakdowns
- Account auth: email/password signup & login (`scrypt` salted hashes), opaque Bearer sessions (stored only as SHA-256 hashes), multi-device session logout, forgot/reset password, change password, CSV export, and delete account
- REST API (`/api/*`) and GraphQL API (`/graphql`) backed by the same services

---

## Folder Structure

```text
shortly-fullstack/
├── frontend/                   # Next.js App Router UI (port 3000)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.jsx      # Root layout
│   │   │   ├── page.jsx        # Home page
│   │   │   ├── globals.css     # 60-30-10 dark & light theme
│   │   │   ├── api/[...path]/  # Server-side proxy to BACKEND_URL/api/*
│   │   │   ├── graphql/        # Server-side proxy to BACKEND_URL/graphql
│   │   │   └── [code]/         # Server-side proxy to BACKEND_URL/:code
│   │   ├── components/         # Logo, TrendChart, PageBoundary
│   │   ├── features/           # auth, dashboard, links, analytics, settings
│   │   ├── hooks/              # useAnalytics.js
│   │   ├── layout/             # Sidebar.jsx, Topbar.jsx
│   │   ├── lib/                # format.js, ui.js, backendProxy.js
│   │   ├── services/api.js     # Same-origin API client
│   │   └── ShortlyApp.jsx      # App shell
│   ├── .env.example            # BACKEND_URL template
│   ├── next.config.mjs         # devIndicators: false
│   └── package.json
│
├── backend/                    # SOLID Node.js API (port 4000)
│   ├── api/index.js            # Vercel serverless entry
│   ├── src/
│   │   ├── app.js              # Wires DB, cache, repos, services, routes
│   │   ├── config.js           # Loads backend/.env
│   │   ├── server.js           # HTTP server entry
│   │   ├── db/                 # sqliteAdapter.js & neonAdapter.js
│   │   ├── cache/              # upstashCache.js & nullCache.js
│   │   ├── http/               # router.js & helpers.js (rate limit, errors)
│   │   ├── shared/             # crypto, errors, userAgent, validate
│   │   └── modules/            # account, analytics, auth, graphql, links
│   ├── test/api.test.js        # 5 integration tests (:memory: SQLite)
│   ├── .env.example
│   └── package.json
│
├── Dockerfile                  # Backend container
├── render.yaml                 # Render blueprint (backend + frontend)
├── package.json                # Root helper scripts
├── ARCHITECTURE.md             # SOLID & design patterns guide
└── CONTRIBUTING.md
```

---

## High-Level Design (HLD)

```mermaid
flowchart TB
    Browser["Browser / Visitor"]

    subgraph FE["frontend/ (Next.js on Vercel :3000)"]
        UI["React Dashboard UI"]
        Proxy["Server-Only Proxy Routes<br/>/api/*, /graphql, /:code"]
    end

    subgraph BE["backend/ (Node.js on Render :4000)"]
        Router["Router + CORS + Rate Limit"]
        Modules["Auth · Account · Links · Analytics · GraphQL"]
        CachePort["Cache (Upstash or Null)"]
        DbPort["DB (SQLite or Neon Postgres)"]
    end

    Redis[("Upstash Redis")]
    DB[("SQLite / Neon Postgres")]

    Browser -->|"Only sees frontend domain"| UI
    Browser -->|"GET /:code"| Proxy
    UI -->|"Same-origin /api/*"| Proxy
    Proxy -->|"Server-to-server (BACKEND_URL)"| Router
    Router --> Modules
    Modules --> CachePort
    Modules --> DbPort
    CachePort --> Redis
    DbPort --> DB
```

---

## ER Diagram

On Postgres, table names are prefixed with `shortly_` (e.g. `shortly_users`). All SQL lives inside `backend/src/db/` and `backend/src/modules/*/*.repository.js`.

```mermaid
erDiagram
    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        boolean tracking
        boolean preview
        timestamp created_at
    }
    SESSIONS {
        int id PK
        int user_id FK
        text token_hash UK
        text device
        timestamp expires_at
        timestamp last_seen_at
    }
    LINKS {
        int id PK
        int user_id FK
        text title
        text url
        text code UK
        text label
        timestamp created_at
    }
    CLICKS {
        int id PK
        int link_id FK
        text browser
        text os
        text referrer
        timestamp created_at
    }
    RESET_TOKENS {
        int id PK
        int user_id FK
        text token_hash UK
        timestamp expires_at
        timestamp used_at
    }

    USERS ||--o{ SESSIONS : "has"
    USERS ||--o{ LINKS : "owns"
    USERS ||--o{ RESET_TOKENS : "requests"
    LINKS ||--o{ CLICKS : "records"
```

---

## Redirect Flow (LLD)

```mermaid
sequenceDiagram
    actor Visitor
    participant FE as frontend /[code]/route.js
    participant BE as backend redirect.routes.js
    participant Cache as Redis / NullCache
    participant DB as SQLite / Neon

    Visitor->>FE: GET /:code
    FE->>BE: Proxy request (forwards User-Agent & Referer)
    BE->>Cache: get("link:" + code)
    alt Cache Miss
        BE->>DB: Find link + owner prefs
        BE->>Cache: set("link:" + code, 300s)
    end
    opt tracking enabled
        BE->>DB: INSERT click (browser, os, referrer)
    end
    alt preview enabled
        BE-->>FE: 200 preview HTML
    else direct redirect
        BE-->>FE: 302 Location: target URL
    end
    FE-->>Visitor: Same status & Location (backend URL stays hidden)
```

---

## Run Locally

Needs **Node.js 22.5+** and **npm**.

```powershell
# 1. Install dependencies for both apps
npm run install:all

# 2. Copy env templates (first time only)
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
```

Leave `DATABASE_URL` empty in `backend/.env` to use local SQLite (`backend/data/shortly.db`).

Start in two terminals:

```powershell
# Terminal 1 (Backend - http://localhost:4000)
cd backend
npm run dev

# Terminal 2 (Frontend - http://localhost:3000)
cd frontend
npm run dev
```

*(Or from root: `npm run dev:backend` and `npm run dev:frontend`.)*

Run checks:

```powershell
npm test        # 5 backend tests (:memory: SQLite)
npm run build   # Builds frontend/ Next.js app
```

---

## Environment Variables & Safety

| Variable | File | Required | Notes |
| --- | --- | --- | --- |
| `PORT` | `backend/.env` | No | Default `4000` |
| `NODE_ENV` | `backend/.env` | Prod | Set `production` (hides reset tokens from JSON) |
| `DATABASE_URL` | `backend/.env` | Prod | Neon Postgres URL (empty = local SQLite) |
| `SHORTLY_BASE_URL` | `backend/.env` | No | Base URL for API responses |
| `CORS_ORIGIN` | `backend/.env` | Prod | Frontend URL (or `*` while testing) |
| `UPSTASH_REDIS_REST_URL` | `backend/.env` | No | Optional Redis cache URL |
| `UPSTASH_REDIS_REST_TOKEN` | `backend/.env` | No | Optional Redis cache token |
| `BACKEND_URL` | `frontend/.env.local` | Prod | **Server-only** backend URL (never `NEXT_PUBLIC_`) |

`.gitignore` blocks `.env`, `.env.*`, `backend/.env`, `frontend/.env*`, `*.db`, `*.sqlite`, `*.pem`, `*.key`, and `.vercel/`. Never commit real credentials.

---

## Deployment

### Backend on Render
- Connect **`Sujalkathait/shortly`**, set **Root Directory** to `backend`.
- Build: `npm install` · Start: `npm start`.
- Add env vars: `NODE_ENV=production`, `DATABASE_URL` (Neon Postgres), optional Upstash vars, `CORS_ORIGIN` (your frontend URL).
- Check `https://<backend-url>/api/health`.

### Frontend on Vercel
- Import **`Sujalkathait/shortly`**, set **Root Directory** to `frontend` (auto-detects Next.js).
- Add **server-only** env var: `BACKEND_URL=https://<your-render-backend-url>` (no trailing slash).
- Deploy. Because `BACKEND_URL` is server-only, your Render URL never appears in the UI or browser JS.

### Docker (backend)
```powershell
docker build -t shortly-backend .
docker run --env-file backend/.env -e NODE_ENV=production -p 4000:4000 shortly-backend
```

---

## Made by Sujal Kathait

- Live App: [get-shortly.vercel.app](https://get-shortly.vercel.app/)
- GitHub: [@Sujalkathait](https://github.com/Sujalkathait)
- Repository: [github.com/Sujalkathait/shortly](https://github.com/Sujalkathait/shortly)
