# Shortly

[![Live Demo](https://img.shields.io/badge/Live%20App-get--shortly.vercel.app-0f766e?style=for-the-badge&logo=vercel&logoColor=white)](https://get-shortly.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Sujalkathait%2Fshortly-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Sujalkathait/shortly)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.5-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

A decoupled full-stack URL shortener and real-time click analytics web application, built by **Sujal Kathait**.

- **Live Website:** [https://get-shortly.vercel.app/](https://get-shortly.vercel.app/)
- **Source Code:** [https://github.com/Sujalkathait/shortly](https://github.com/Sujalkathait/shortly)

---

## Tech Stack

| Layer | Technologies | Purpose |
| --- | --- | --- |
| **Frontend** | ![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=flat-square&logo=greensock&logoColor=black) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white) | App Router UI, server-side proxy routes, OG image generation, 60-30-10 dark/light UI, Lucide icons, GSAP animations |
| **Backend** | ![Node.js](https://img.shields.io/badge/Node.js_22+-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![GraphQL](https://img.shields.io/badge/GraphQL-E10098?style=flat-square&logo=graphql&logoColor=white) ![JavaScript](https://img.shields.io/badge/ESM-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | SOLID REST API (`/api/*`), GraphQL API (`/graphql`), `scrypt` + SHA-256 auth, HMAC-signed webhooks |
| **Database & Cache** | ![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Upstash](https://img.shields.io/badge/Upstash_Redis-00E9A3?style=flat-square&logo=upstash&logoColor=black) | Built-in `node:sqlite` for local dev/tests, Neon Postgres HTTP SQL in production, Upstash Redis redirect caching |
| **Hosting & DevOps** | ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white) ![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white) | Frontend deployed on Vercel, backend deployed on Render with `Dockerfile` / `render.yaml` |

---

## Project Description

**Shortly** lets users turn long web URLs into clean, shareable short links (random codes or custom aliases) and track how visitors interact with them in real time.

The project is organized into two independent applications inside one repository:
- **`frontend/`** — A Next.js (App Router) + React dashboard deployed on **Vercel** (`localhost:3000` locally).
- **`backend/`** — A modular Node.js REST & GraphQL API built with **SOLID principles** deployed on **Render** (`localhost:4000` locally).

Every browser request stays on the frontend origin (`/api/*`, `/graphql`, `/:code`). Next.js server-side proxy routes forward requests to the server-only `BACKEND_URL` environment variable so the backend server address is never exposed in the UI or browser DevTools.

---

## Problem Statement

Long URLs (campaign links, documentation URLs, cloud storage links, and tracking parameters) are hard to type, look cluttered when shared, and offer no visibility into who clicked them after sharing. On the other hand, many public shorteners either mix user data together, lack transparent analytics, or expose backend infrastructure directly from the client.

**Shortly solves this by providing:**
1. Clean, memorable short links and custom aliases under the user's own account.
2. Accurate click analytics (7/14/30-day trends, browser, OS, referrer, and hourly/weekday patterns) without relying on fake or seeded metrics.
3. Account-level privacy controls (optional click tracking, optional pre-redirect preview screen, and multi-device session revocation).
4. A clean, loosely coupled architecture where a server-side proxy hides the backend origin and protects against common web vulnerabilities.

---

## Functional Requirements

| ID | Feature Area | Requirement |
| --- | --- | --- |
| **FR-1** | **Authentication** | Users can register (`Sign Up`), log in (`Log in`), log out, and request a password reset (`Forgot password?`). |
| **FR-2** | **Session Management** | Users can view active device sessions and revoke/sign out individual sessions or other devices after a password change. |
| **FR-3** | **URL Shortening** | Authenticated users can create short links from any valid `http://` or `https://` URL with an auto-generated 7-character code or custom alias (`3–24` chars) and an optional title/label. |
| **FR-4** | **Link Redirection** | Visiting `GET /:code` resolves the destination URL (`302` redirect) or shows a safe link preview page first if the owner enabled preview mode. |
| **FR-5** | **Link Management & Export** | Users can search, filter, copy, delete their own links, and export their links and click counts as a safe CSV file. |
| **FR-6** | **Click Analytics** | Each redirect (when tracking is enabled) records browser, OS, and referrer, powering dashboard cards, 7/14/30-day trend charts, growth percentage, and recent activity logs. |
| **FR-7** | **Account Preferences & Deletion** | Users can update profile settings, toggle click tracking and link preview, change their password, or permanently delete their account and cascading data. |
| **FR-8** | **REST, GraphQL & Webhooks** | Core operations are exposed via REST (`/api/*`), GraphQL (`/graphql`), and HMAC-signed webhook event delivery (`link.created`, `click.recorded`). |

---

## Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| **Performance & Speed** | Fast initial render (`inlineCss`, code splitting, skeleton loaders, zero demo seed bloat), gzip compression on JSON/API responses, GPU-composited GSAP animations respecting `prefers-reduced-motion`, and optional Upstash Redis read caching (`300s` TTL) on redirects. |
| **Security** | Parameterized SQL queries (prevents SQL injection), `scrypt` salted password hashing with `timingSafeEqual`, SHA-256 hashed Bearer tokens, strict URL/SSRF blocklist (blocks `localhost`, private IPv4/IPv6 ranges, and `javascript:` URLs), CSV formula-injection escaping, rate limiting on auth endpoints (`30` requests / `15 min` / IP), and security headers (`CSP`, `COOP`, `HSTS`, `X-Frame-Options: DENY`). |
| **Privacy & Isolation** | Server-side Next.js proxy hides `BACKEND_URL` from the client; foreign link or session IDs return `404` so data across accounts is never leaked. |
| **Portability & Reliability** | Runs with zero external DB setup locally via Node.js built-in **SQLite**, switches cleanly to **Neon Postgres** in production via `DATABASE_URL`, and fails open if Redis cache is unavailable. |
| **Maintainability** | Decoupled `frontend/` and `backend/` folders using SOLID layers (`adapters → repositories → services → routes`) and automated backend integration tests (`node --test`). |
| **Usability & Accessibility** | Responsive mobile-first 60-30-10 dark/light theme UI, keyboard-accessible controls, visible error/loading states, and Open Graph / Twitter / Apple Touch Icon metadata for clean link sharing. |

---

## High-Level Design (HLD)

```mermaid
flowchart TB
    User["User / Visitor Browser"]

    subgraph FE["frontend/ — Next.js App Router (Vercel)"]
        UI["React Dashboard & Auth UI"]
        Proxy["Server-Side Proxy Routes<br/>(/api/*, /graphql, /:code)"]
    end

    subgraph BE["backend/ — Modular Node.js API (Render)"]
        Router["HTTP Router + Security Headers + Rate Limit"]
        Services["Modules: Auth · Account · Links · Analytics · GraphQL · Webhooks"]
        Cache["Cache Port (Upstash Redis / NullCache)"]
        DB["DB Port (SQLite / Neon Postgres)"]
    end

    Redis[("Upstash Redis")]
    Store[("SQLite (Dev) / Neon Postgres (Prod)")]
    HookTarget["Webhook Endpoints"]

    User -->|"HTML / Assets / Same-origin API calls"| UI
    User -->|"GET /:code"| Proxy
    UI -->|"Same-origin fetch"| Proxy
    Proxy -->|"Server-to-server (BACKEND_URL)"| Router
    Router --> Services
    Services --> Cache
    Services --> DB
    Services -.->|"Signed HMAC JSON Events"| HookTarget
    Cache --> Redis
    DB --> Store
```

**Why this design works:**
- **Frontend (`frontend/`)** only handles UI, loading states, charts, and same-origin proxy forwarding.
- **Backend (`backend/`)** owns authentication, URL validation, redirect lookup, analytics aggregation, and persistence.
- Both communicate strictly over HTTP (`REST`, `GraphQL`, `/:code`), keeping them deployable and testable independently.

---

## ER Diagram & Database Relations

In production on **Neon Postgres**, table names are prefixed with `shortly_` (e.g., `shortly_users`). In local dev/tests on **SQLite**, unprefixed table names (`users`, `sessions`, etc.) are used.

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
        timestamp created_at
        timestamp last_seen_at
        timestamp expires_at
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
    WEBHOOKS {
        int id PK
        int user_id FK
        text url
        text secret
        text events
        timestamp created_at
    }

    USERS ||--o{ SESSIONS : "has active"
    USERS ||--o{ LINKS : "owns"
    USERS ||--o{ RESET_TOKENS : "requests"
    USERS ||--o{ WEBHOOKS : "configures"
    LINKS ||--o{ CLICKS : "tracks"
```

### Entity Relations (Simple Summary)

| Relationship | Cardinality | Foreign Key | Delete Behavior | Meaning |
| --- | --- | --- | --- | --- |
| `USERS` → `SESSIONS` | **1 : Many** | `sessions.user_id → users.id` | `ON DELETE CASCADE` | One user can be signed in on multiple devices; deleting the user removes all sessions. |
| `USERS` → `LINKS` | **1 : Many** | `links.user_id → users.id` | `ON DELETE CASCADE` | One user can create and manage many short links. |
| `LINKS` → `CLICKS` | **1 : Many** | `clicks.link_id → links.id` | `ON DELETE CASCADE` | Each short link records multiple timestamped click events; deleting a link removes its clicks. |
| `USERS` → `RESET_TOKENS` | **1 : Many** | `reset_tokens.user_id → users.id` | `ON DELETE CASCADE` | One user can have password reset token records with expiry timestamps. |
| `USERS` → `WEBHOOKS` | **1 : Many** | `webhooks.user_id → users.id` | `ON DELETE CASCADE` | One user can register webhook URLs to receive signed `link.created` / `click.recorded` events. |

---

## Redirect Flow (LLD)

```mermaid
sequenceDiagram
    actor Visitor
    participant FE as frontend/[code]/route.js
    participant BE as backend/redirect.routes.js
    participant Cache as Upstash Redis / NullCache
    participant DB as SQLite / Neon Postgres

    Visitor->>FE: GET /:code
    FE->>BE: Forward request + User-Agent & Referer
    BE->>Cache: get("link:" + code)
    alt Cache Miss
        BE->>DB: Query link + owner preferences
        BE->>Cache: set("link:" + code, TTL 300s)
    end
    opt owner tracking == true
        BE->>DB: INSERT click (browser, os, referrer)
    end
    alt owner preview == true
        BE-->>FE: 200 HTML Preview Page
    else direct redirect
        BE-->>FE: 302 Location: destination URL
    end
    FE-->>Visitor: Return response (backend URL stays hidden)
```

---

## Folder Structure

```text
shortly-fullstack/
├── frontend/                   # Next.js 16 (App Router) UI (port 3000)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.jsx      # Root layout + SEO / Open Graph metadata
│   │   │   ├── page.jsx        # Home / App shell entry
│   │   │   ├── globals.css     # 60-30-10 dark & light theme styles
│   │   │   ├── icon.svg        # SVG favicon
│   │   │   ├── apple-icon.jsx  # Generated 180x180 Apple touch icon
│   │   │   ├── opengraph-image.jsx  # Generated 1200x630 Open Graph PNG
│   │   │   ├── twitter-image.jsx    # Generated 1200x630 Twitter PNG
│   │   │   ├── manifest.js     # Web App Manifest
│   │   │   ├── robots.js       # Crawler rules
│   │   │   ├── api/[...path]/  # Server-side proxy -> BACKEND_URL/api/*
│   │   │   ├── graphql/        # Server-side proxy -> BACKEND_URL/graphql
│   │   │   └── [code]/         # Server-side proxy -> BACKEND_URL/:code
│   │   ├── components/         # Loaders, Logo, PageBoundary, TrendChart
│   │   ├── features/           # auth, dashboard, links, analytics, settings
│   │   ├── hooks/              # useAnalytics.js
│   │   ├── layout/             # Sidebar.jsx, Topbar.jsx
│   │   ├── lib/                # backendProxy.js, format.js, gsap.js, ogImage.jsx
│   │   ├── services/api.js     # Same-origin API client
│   │   └── ShortlyApp.jsx      # Main authenticated/auth app wrapper
│   ├── .env.example            # BACKEND_URL template
│   ├── next.config.mjs         # CSP, security headers, caching, Turbopack config
│   └── package.json
│
├── backend/                    # SOLID Node.js API (port 4000)
│   ├── api/index.js            # Serverless adapter entry
│   ├── src/
│   │   ├── app.js              # Composition root (wires DB, cache, repos, services, routes)
│   │   ├── config.js           # Reads backend/.env
│   │   ├── server.js           # HTTP server entrypoint
│   │   ├── db/                 # sqliteAdapter.js & neonAdapter.js
│   │   ├── cache/              # upstashCache.js & nullCache.js
│   │   ├── http/               # router.js & helpers.js (rate limit, gzip, errors)
│   │   ├── shared/             # crypto, errors, userAgent, validate
│   │   └── modules/            # account, analytics, auth, graphql, links, webhooks
│   ├── test/api.test.js        # Backend integration tests (:memory: SQLite)
│   ├── .env.example
│   └── package.json
│
├── ARCHITECTURE.md             # Plain-English SOLID & design patterns guide
├── Dockerfile                  # Container image for backend/
├── render.yaml                 # Render deployment blueprint
└── package.json                # Root helper scripts
```

---

## Real Problems Encountered & Fixed

1. **`graphql` dependency misplaced:** Moved `graphql` from `frontend/` to `backend/package.json` where the GraphQL server actually runs (`ERR_MODULE_FOUND` on `npm test` fixed).
2. **Windows SQLite path bug:** Replaced `new URL(..., import.meta.url).pathname` (which left `/C:/...` on Windows) with `fileURLToPath(...)` in `backend/src/db/index.js`.
3. **Broken form field styling & duplicate React keys:** Fixed `.icon-btn.field` CSS typo in `globals.css`, applied the 60-30-10 color palette, and made dashboard activity keys unique.
4. **Render URL exposure & `404` root route:** Added `GET /` JSON health response in `router.js` and replaced direct `NEXT_PUBLIC_API_URL` calls with Next.js server-side proxy routes using server-only `BACKEND_URL`.
5. **Removed fake/seed data & redundant auth controls:** Removed demo accounts and fake charts, added proper `Back` / `Exit` flows, replaced `motion` with lightweight `gsap` animations for faster loads, and added Open Graph social preview images.

---

## Run Locally

Requires **Node.js 22.5+** and **npm**.

```powershell
# 1. Install dependencies for both frontend and backend
npm run install:all

# 2. Copy environment templates (first run only)
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
```

Leave `DATABASE_URL` empty in `backend/.env` to use local SQLite (`backend/data/shortly.db`).

Run both servers in separate terminals:

```powershell
# Terminal 1 — Backend (http://localhost:4000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:3000)
cd frontend
npm run dev
```

*(Or from the root directory: `npm run dev:backend` and `npm run dev:frontend`.)*

Run verification commands:

```powershell
npm test        # Runs backend integration tests (:memory: SQLite)
npm run build   # Builds frontend/ Next.js production bundle
```

---

## Environment Variables & Security

| Variable | File | Required | Purpose |
| --- | --- | --- | --- |
| `PORT` | `backend/.env` | No | Backend port (default `4000`) |
| `NODE_ENV` | `backend/.env` | Prod | Set `production` (hides reset tokens, enables HSTS) |
| `DATABASE_URL` | `backend/.env` | Prod | Neon Postgres URL (empty = local SQLite) |
| `SHORTLY_BASE_URL` | `backend/.env` | No | Public base URL for short links |
| `CORS_ORIGIN` | `backend/.env` | Prod | Allowed frontend origin |
| `UPSTASH_REDIS_REST_URL` | `backend/.env` | No | Optional Upstash Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | `backend/.env` | No | Optional Upstash Redis REST token |
| `BACKEND_URL` | `frontend/.env.local` | Prod | **Server-only** backend URL (never prefix with `NEXT_PUBLIC_`) |

`.gitignore` excludes `.env`, `.env.*`, `backend/.env`, `frontend/.env*`, `*.db`, `*.sqlite`, `*.pem`, and `*.key` so credentials are never committed.

---

## Deployment

### Backend on Render
1. Connect **`Sujalkathait/shortly`** on Render and set **Root Directory** to `backend`.
2. **Build Command:** `npm install` · **Start Command:** `npm start`.
3. Set environment variables: `NODE_ENV=production`, `DATABASE_URL` (Neon Postgres), `CORS_ORIGIN=https://get-shortly.vercel.app`, and optional Upstash Redis credentials.
4. Verify `GET https://<your-render-url>/api/health` returns `{"ok":true,...}`.

### Frontend on Vercel
1. Import **`Sujalkathait/shortly`** on Vercel and set **Root Directory** to `frontend`.
2. Add the **server-only** environment variable: `BACKEND_URL=https://<your-render-url>` (no trailing slash).
3. Deploy — all `/api/*`, `/graphql`, and `/:code` requests proxy through Vercel without exposing the Render origin.

### Docker (Backend)
```powershell
docker build -t shortly-backend .
docker run --env-file backend/.env -e NODE_ENV=production -p 4000:4000 shortly-backend
```

---

## Author

**Sujal Kathait**
- Live App: [https://get-shortly.vercel.app/](https://get-shortly.vercel.app/)
- GitHub: [@Sujalkathait](https://github.com/Sujalkathait)
- Repository: [https://github.com/Sujalkathait/shortly](https://github.com/Sujalkathait/shortly)
