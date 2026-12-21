# Shortly

Shortly is a full-stack **URL shortener with click analytics** (like Bitly).

It is built as **two loosely coupled apps** in one repository:
- **`frontend/`** — **Next.js (App Router)** web dashboard (`http://localhost:3000`)
- **`backend/`** — **Node.js REST & GraphQL API** (`http://localhost:4000`) built with **SOLID principles**

They have separate `package.json` files, separate `.env` files, and talk **only over HTTP** (`REST /api/*`, `GraphQL /graphql`, and `GET /:code`).

---

## How to Explain This Project in 30 Seconds

> "Shortly is a URL shortener split into two independent apps: a **Next.js** frontend dashboard and a **SOLID Node.js** backend API. Users can sign up, create short links or custom aliases, share links with an optional preview page, and track clicks by date, browser, OS, and referrer. The backend uses **Dependency Injection** so it can switch between **SQLite** (local dev/tests) and **Neon Postgres** (production), and supports optional **Upstash Redis** caching with automatic fallback to the database."

---

## Main Features

- **Short Links:** Create 7-character short codes or custom aliases (3–24 chars), prevent duplicates/reserved words, search, sort, copy, delete, and export as CSV.
- **Redirects & Preview:** `GET /:code` redirects (`302`) to the original URL and records clicks. Users can toggle an optional warning/preview page before redirecting.
- **Click Analytics:** 7 / 14 / 30-day trend charts, growth %, daily average, best day, browser/OS/referrer breakdowns, hourly/weekday activity, and recent click feed.
- **Auth & Security:** Salted `scrypt` password hashing, SHA-256 hashed Bearer session tokens, multi-device session logout, password change/reset, rate limiting on auth routes, parameterized SQL, and account deletion (cascades user data).
- **REST + GraphQL:** Same services power both `/api/*` and `/graphql`.
- **Demo Mode:** One-click demo account (5 links, 23 clicks) plus offline fallback in the UI if the backend is down.

---

## Folder Structure

```text
shortly-fullstack/
├── frontend/                   # Next.js UI app (port 3000)
│   ├── src/
│   │   ├── app/                # Next.js layout.jsx, page.jsx, globals.css
│   │   ├── components/         # Shared UI (Logo, TrendChart, PageBoundary)
│   │   ├── features/           # auth, dashboard, links, analytics, settings
│   │   ├── hooks/              # useAnalytics.js
│   │   ├── layout/             # Sidebar.jsx, Topbar.jsx
│   │   ├── lib/                # format.js, ui.js, demo-data.js
│   │   ├── services/api.js     # HTTP client talking to backend
│   │   └── ShortlyApp.jsx      # Main dashboard shell
│   ├── .env.example            # Template for frontend/.env.local
│   ├── next.config.mjs
│   ├── vercel.json
│   └── package.json
│
├── backend/                    # SOLID Node.js API (port 4000)
│   ├── api/index.js            # Vercel serverless entry
│   ├── src/
│   │   ├── app.js              # Wires everything together (Dependency Injection)
│   │   ├── config.js           # Loads env vars (PORT, DATABASE_URL, CORS_ORIGIN)
│   │   ├── server.js           # Starts HTTP server
│   │   ├── db/                 # SQLite (local) & Neon Postgres (prod) adapters
│   │   ├── cache/              # Upstash Redis & NullCache adapters
│   │   ├── http/               # Router, CORS, rate limit, error handling
│   │   ├── shared/             # crypto, errors, userAgent, validation
│   │   └── modules/            # account, analytics, auth, graphql, links
│   ├── test/api.test.js        # 5 integration tests (in-memory SQLite)
│   ├── .env.example            # Template for backend/.env
│   ├── vercel.json
│   └── package.json
│
├── Dockerfile                  # Docker build for backend
├── render.yaml                 # Render deploy config (both apps)
├── package.json                # Root helper scripts
├── ARCHITECTURE.md             # Simple architecture, SOLID & patterns guide
└── CONTRIBUTING.md             # How to contribute & PR checklist
```

---

## High-Level Design (HLD)

```mermaid
flowchart TB
    User["User / Browser"]
    Visitor["Short-Link Visitor"]

    subgraph FE["Frontend (frontend/ - Next.js :3000)"]
        UI["React Dashboard UI"]
        API["services/api.js (HTTP Client)"]
    end

    subgraph BE["Backend (backend/ - Node.js :4000)"]
        Router["HTTP Router + CORS + Rate Limit"]
        Modules["Modules: Auth, Account, Links, Analytics, GraphQL"]
        CachePort["Cache Adapter (Upstash or Null)"]
        DbPort["DB Adapter (SQLite or Neon)"]
    end

    subgraph Data["Storage"]
        Redis[("Upstash Redis (Optional)")]
        DB[("SQLite (Dev) / Neon Postgres (Prod)")]
    end

    User --> UI
    UI --> API
    API -->|"REST /api/*"| Router
    User -->|"POST /graphql"| Router
    Visitor -->|"GET /:code"| Router

    Router --> Modules
    Modules --> CachePort
    Modules --> DbPort
    CachePort --> Redis
    DbPort --> DB
```

---

## ER Diagram (Database Tables)

On Postgres, table names are prefixed with `shortly_` (e.g. `shortly_users`).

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

    USERS ||--o{ SESSIONS : "logs in"
    USERS ||--o{ LINKS : "owns"
    USERS ||--o{ RESET_TOKENS : "requests"
    LINKS ||--o{ CLICKS : "gets"
```

---

## Class Diagram (Backend)

```mermaid
classDiagram
    class App {
        +createApp()
    }
    class DbPort {
        <<interface>>
        +init()
        +get(sql, params)
        +all(sql, params)
        +run(sql, params)
    }
    class CachePort {
        <<interface>>
        +get(key)
        +set(key, val, ttl)
        +del(key)
    }
    class Services {
        +AuthService
        +AccountService
        +LinksService
        +AnalyticsService
    }
    class Repositories {
        +UserRepository
        +AuthRepository
        +LinkRepository
        +ClickRepository
    }

    DbPort <|.. SqliteAdapter
    DbPort <|.. NeonAdapter
    CachePort <|.. UpstashCache
    CachePort <|.. NullCache
    App --> DbPort
    App --> CachePort
    App --> Services
    Services --> Repositories
    Services --> CachePort
    Repositories --> DbPort
```

---

## LLD — Short-Link Redirect Flow

```mermaid
sequenceDiagram
    actor Visitor
    participant Router as Backend Router
    participant Cache as Cache (Redis / Null)
    participant LinkRepo as LinkRepository
    participant ClickRepo as ClickRepository

    Visitor->>Router: GET /:code
    Router->>Cache: get("link:" + code)
    alt Cache Hit
        Cache-->>Router: link data
    else Cache Miss
        Cache-->>Router: null
        Router->>LinkRepo: findRedirectTarget(code)
        LinkRepo-->>Router: link data
        Router->>Cache: set("link:" + code, link, 300s)
    end

    alt Not Found
        Router-->>Visitor: 404 Not Found
    else Found
        opt tracking is ON
            Router->>ClickRepo: record(browser, os, referrer)
        end
        alt preview is ON
            Router-->>Visitor: 200 Preview HTML page
        else Direct Redirect
            Router-->>Visitor: 302 Redirect to original URL
        end
    end
```

*(For a simple guide to SOLID principles, design patterns, and interview Q&A, read [ARCHITECTURE.md](ARCHITECTURE.md).)*

---

## How to Run Locally

**Requirement:** Node.js **22.5+** and npm.

### 1. Install dependencies
```powershell
npm run install:all
```

### 2. Create `.env` files (first time only)
```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
```
*(Leave `DATABASE_URL` empty in `backend/.env` to use local SQLite automatically.)*

### 3. Start both apps (use two terminals)

**Option A — Using `cd` (inside each folder):**
```powershell
# Terminal 1 (Backend - http://localhost:4000)
cd backend
npm run dev

# Terminal 2 (Frontend - http://localhost:3000)
cd frontend
npm run dev
```

**Option B — From project root:**
```powershell
# Terminal 1
npm run dev:backend

# Terminal 2
npm run dev:frontend
```

Open **http://localhost:3000** in your browser.

### 4. Run tests & production build
```powershell
npm test        # Runs 5 backend tests (:memory: SQLite)
npm run build   # Builds frontend/ Next.js app
```

---

## `.env` Safety & Variables

| Variable | File | Required | What It Does |
| --- | --- | --- | --- |
| `PORT` | `backend/.env` | No | Backend port (default `4000`) |
| `NODE_ENV` | `backend/.env` | No | Set `production` when deployed |
| `DATABASE_URL` | `backend/.env` | Prod only | Neon Postgres URL (empty = local SQLite) |
| `SHORTLY_BASE_URL` | `backend/.env` | No | Public domain for short links |
| `CORS_ORIGIN` | `backend/.env` | Prod | Your frontend URL (default `*`) |
| `UPSTASH_REDIS_REST_URL` | `backend/.env` | No | Optional Redis cache URL |
| `UPSTASH_REDIS_REST_TOKEN` | `backend/.env` | No | Optional Redis cache token |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | Prod | Public backend URL (no trailing slash) |

**Safety rules:**
- Never commit `.env` or `.env.local` (already blocked by `.gitignore`).
- Never put DB/Redis secrets in `NEXT_PUBLIC_*` variables — those are visible in the browser.
- Always set `NODE_ENV=production` in hosting so reset tokens are never returned in API JSON.

---

## How to Deploy

### Step 1: Create a free Neon Postgres database
Go to [neon.tech](https://neon.tech), create a project, and copy the `DATABASE_URL`. *(Vercel serverless and Render free tier do not keep local SQLite files.)*

### Step 2: Deploy `backend/` and `frontend/`

**Option A — Vercel (recommended, 2 projects from 1 repo):**
1. **Backend:** Import repo → set **Root Directory** to `backend` → add `NODE_ENV=production`, `DATABASE_URL`, `SHORTLY_BASE_URL`, `CORS_ORIGIN` (your frontend URL), and optional Upstash vars → **Deploy**.
2. **Frontend:** Import repo again → set **Root Directory** to `frontend` (Next.js) → add `NEXT_PUBLIC_API_URL` (your backend URL, no trailing slash) → **Deploy**.

**Option B — Render (`render.yaml`):**
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint** → pick this repo.
2. Fill in the env vars for `shortly-backend` and `shortly-frontend` → **Apply**.

**Option C — Docker (backend):**
```powershell
docker build -t shortly-backend .
docker run --env-file backend/.env -e NODE_ENV=production -p 4000:4000 shortly-backend
```

### Step 3: Quick check after deploy
1. Visit `https://<backend-url>/api/health` → expect `{ "ok": true, "database": "postgres" }`.
2. Visit `https://<frontend-url>`, create a link, open the short URL, and confirm the click count increases.

---

## Main API Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Server, DB, and cache status |
| `POST` | `/api/auth/signup`, `/login`, `/demo` | No | Sign up / log in / demo login |
| `POST` | `/api/auth/forgot`, `/reset` | No | Password reset flow |
| `POST` | `/api/auth/logout` | Yes | Log out current session |
| `GET`/`PATCH`/`DELETE` | `/api/me` | Yes | Profile & delete account |
| `POST` | `/api/me/change-password` | Yes | Change password |
| `PATCH` | `/api/me/preferences` | Yes | Tracking & preview toggles |
| `GET`/`DELETE` | `/api/me/sessions` | Yes | Manage active devices |
| `GET`/`POST` | `/api/links` | Yes | List or create short links |
| `DELETE` | `/api/links/:id` | Yes | Delete link & clear cache |
| `GET` | `/api/analytics?days=7\|14\|30` | Yes | Click stats & breakdowns |
| `GET` | `/api/export.csv` | Yes | Export links as CSV |
| `GET` | `/:code` | No | Redirect (`302`) or preview |
| `POST` | `/graphql` | Yes | GraphQL API (`GET` shows help) |
