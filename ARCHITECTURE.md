# Shortly — Architecture & High-Level Design (HLD)

This document details **how Shortly is architected** from the system level down to each separated module, third-party integration, and database/cache adapter. Every diagram and boundary reflects the actual implementation in `frontend/` and `backend/`.

## Table of Contents

- [1. System-Wide High-Level Design (HLD)](#1-system-wide-high-level-design-hld)
- [2. Frontend and BFF Proxy Module](#2-frontend-and-bff-proxy-module)
- [3. Auth and Session Module](#3-auth-and-session-module)
- [4. Account and Device Management Module](#4-account-and-device-management-module)
- [5. Links and Redirect Engine](#5-links-and-redirect-engine)
- [6. Analytics Engine](#6-analytics-engine)
- [7. Webhooks Module](#7-webhooks-module)
- [8. Database and Cache Layer](#8-database-and-cache-layer)
- [9. Third-Party Services and Deployment Topology](#9-third-party-services-and-deployment-topology)
- [10. SOLID Principles and Design Patterns](#10-solid-principles-and-design-patterns)
- [11. Security Checklist and Scaling Roadmap](#11-security-checklist-and-scaling-roadmap)

---

## 1. System-Wide High-Level Design (HLD)

Shortly uses a **decoupled BFF (Backend-for-Frontend) + Modular Monolith** architecture:
- **`frontend/` (React 19 + Vite on Vercel)** owns the UI, static Open Graph assets, CSP security headers, and server-side proxy routes (`vite.config.js` locally, `api/gateway.js` on Vercel) so the backend origin (`BACKEND_URL`) is never exposed to the browser.
- **`backend/` (Node.js 22+ on Render / Docker)** owns authentication, validation, rate limiting, redirect caching, analytics aggregation, webhook dispatch, and Neon Postgres persistence (`backend/sql/schema.sql`).

```mermaid
flowchart TB
    subgraph Clients["Clients and Consumers"]
        Browser["User Browser<br/>(Dashboard, Auth, Landing UI)"]
        Visitor["Link Visitor<br/>(GET /:code)"]
    end

    subgraph FE["frontend/ — React 19 + Vite (Vercel)"]
        AppUI["React 19 Feature Slices<br/>(landing · auth · dashboard · links · analytics · settings)"]
        ApiFacade["services/api.js Facade<br/>(Bearer Token + Same-Origin Calls)"]
        ProxyApi["BFF Proxy: /api/... -> api/gateway.js"]
        ProxyCode["BFF Proxy: /:code -> api/gateway.js"]
    end

    subgraph Gateway["backend/src/http/ — HTTP Gateway Pipeline"]
        Security["Security Headers + CORS + Path Traversal Guard"]
        RateLimit["Global Rate Limiter<br/>(180 req / 1 min / IP)"]
        Dispatcher["Router & Auth Middleware<br/>(Bearer Token Check + Gzip > 1 KB)"]
    end

    subgraph Modules["backend/src/modules/ — Separated Domain Modules"]
        AuthMod["Auth Module<br/>(Signup · Login · Reset · 30/15m Limiter)"]
        AccountMod["Account Module<br/>(Profile · Devices · Prefs · Delete)"]
        LinksMod["Links & Redirect Module<br/>(Shorten · Alias · CSV · /:code)"]
        AnalyticsMod["Analytics Module<br/>(Trends · Growth · TZ Heatmaps)"]
        WebhookMod["Webhooks Module<br/>(HMAC-SHA256 Event Delivery)"]
    end

    subgraph Ports["backend/src/ — Ports & Adapters"]
        CachePort["CachePort<br/>(upstashCache or nullCache)"]
        DbPort["DatabasePort<br/>(neonAdapter or :memory: SQLite tests)"]
    end

    subgraph External["Database, Cache & Third-Party Services"]
        Neon[("Neon Postgres<br/>backend/sql/schema.sql")]
        Upstash[("Upstash Redis<br/>Prod REST Cache (300s TTL)")]
        HookTargets["External Webhook Endpoints<br/>(Outbound HTTPS)"]
    end

    Browser -->|"HTTPS"| AppUI
    AppUI --> ApiFacade
    ApiFacade -->|"Same-origin /api/*"| ProxyApi
    Visitor -->|"GET /:code"| ProxyCode

    ProxyApi -->|"Server-to-Server (BACKEND_URL)"| Security
    ProxyCode -->|"Server-to-Server (BACKEND_URL)"| Security

    Security --> RateLimit --> Dispatcher
    Dispatcher -->|"/api/auth/*"| AuthMod
    Dispatcher -->|"/api/me*"| AccountMod
    Dispatcher -->|"/api/links*, /:code"| LinksMod
    Dispatcher -->|"/api/analytics"| AnalyticsMod
    Dispatcher -->|"/api/webhooks*"| WebhookMod

    LinksMod -.->|"link.created · click.recorded"| WebhookMod
    WebhookMod -.->|"Signed POST (5s timeout)"| HookTargets

    AuthMod --> DbPort
    AccountMod --> DbPort
    AccountMod --> CachePort
    LinksMod --> DbPort
    LinksMod --> CachePort
    AnalyticsMod --> DbPort
    WebhookMod --> DbPort

    DbPort --> Neon
    CachePort --> Upstash
```

### Request Pipeline (`backend/src/app.js` & `backend/src/http/router.js`)

`app.js` acts as the **Composition Root**, instantiating adapters, repositories, services, and route handlers once and injecting only what each module requires:

```text
Incoming HTTP Request
  -> Security Headers & CORS (applySecurityHeaders)
  -> URL Length (<= 2048) & Traversal Guard (rejects .., %2e%2e, \, \0)
  -> Global Rate Limiter (180 req / 60s / IP) -> wait for DB schema init
  -> Branch:
       GET  /             -> Service metadata JSON
       GET  /api/health   -> Health status (db.kind, cache.kind)
       *    /api/auth/*   -> Auth Routes (unauthenticated + 30 req / 15m limiter)
       *    /api/*        -> Bearer Token Auth -> Protected Module Routes
       GET  /:code        -> Short-Link Redirect Handler
  -> handleRouteError (maps AppError subclasses to 400/401/404/409/429 JSON)
```

---

## 2. Frontend and BFF Proxy Module

**Location:** `frontend/`

The frontend enforces a strict **same-origin security boundary**. Browser JavaScript never reads `BACKEND_URL`; every API and redirect request flows through server-side proxy handlers (`vite.config.js` locally, `api/gateway.js` on Vercel, `server.js` for Node preview).

```mermaid
flowchart LR
    subgraph Browser["Browser Runtime"]
        Shell["ShortlyApp.jsx<br/>(State, Theme, /, /login, /signup)"]
        Slices["Feature Slices<br/>(landing · auth · dashboard · links · analytics · settings)"]
        Hook["hooks/useAnalytics.js<br/>(Client Cache + Fetch)"]
        Client["services/api.js<br/>(Bearer Token from localStorage, 25s Timeout)"]
    end

    subgraph VercelVite["Vercel / Vite Proxy Layer"]
        Headers["vercel.json<br/>(CSP · COOP · HSTS · X-Frame-Options: DENY)"]
        Meta["Static Brand Assets<br/>(icon.svg · apple-touch-icon.png · og-image.png)"]
        ApiProxy["/api/* & /:code Rewrites -> api/gateway.js"]
        Helper["lib/proxyCore.js<br/>(Server-only BACKEND_URL, 64 KB Limit, Allowlisted Headers)"]
    end

    Backend["Backend API<br/>(BACKEND_URL)"]

    Shell --> Slices
    Slices --> Hook --> Client
    Slices --> Client
    Client -->|"fetch('/api/*')"| ApiProxy
    ApiProxy --> Helper
    Helper -->|"fetch(BACKEND_URL, redirect: manual)"| Backend
    Headers -.->|"Applied to /*"| Browser
    Meta -.->|"Cached 24h + SWR 7d"| Browser
```

**Key responsibilities:**
- **`lib/proxyCore.js` & `api/gateway.js`:** Forwards only `authorization`, `content-type`, `user-agent`, `referer`, and `x-forwarded-for`; sets `redirect: 'manual'`; returns `504` on 25s timeout or `502` on upstream failure.
- **`vercel.json` & `vite.config.js`:** Enforces `CSP`, `COOP: same-origin`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `HSTS` while keeping SPA routes (`/`, `/login`, `/signup`) separate from redirect slugs.

---

## 3. Auth and Session Module

**Location:** `backend/src/modules/auth/` (`auth.routes.js`, `auth.service.js`, `auth.repository.js`)

Shortly uses **opaque, database-backed Bearer tokens** rather than stateless JWTs so users can view active devices, sign out immediately, and revoke sessions across devices when changing or resetting a password.

```mermaid
flowchart TB
    Req["POST /api/auth/*"] --> RL{"Auth Rate Limiter<br/>(30 req / 15 min / IP)"}
    RL -->|"Exceeded"| E429["429 TooManyRequestsError"]
    RL -->|"Allowed"| Route{"Endpoint"}

    Route -->|"/signup"| ValidateUp["Validate Name, Email, Password (8-128)"]
    ValidateUp --> HashUp["scryptSync(pw, 16B salt, 64B)<br/>+ Insert User"]
    HashUp --> Issue

    Route -->|"/login"| VerifyPw["Lookup User by Email<br/>+ timingSafeEqual(scrypt)"]
    VerifyPw -->|"Mismatch"| E401["401 UnauthorizedError"]
    VerifyPw -->|"Match"| Issue

    Issue["Generate 32B random token<br/>Store SHA-256(token) + Device UA<br/>TTL = 30 days"] --> ReturnTok["Return user, token, sessionId"]

    Route -->|"/forgot"| Forgot["Generate 32B resetToken<br/>Store SHA-256 in reset_tokens<br/>TTL = 1 hour"]
    Forgot -->|"NODE_ENV=production"| SafeMsg["Return generic message only"]
    Forgot -->|"Dev / Test"| DevMsg["Return message + resetToken"]

    Route -->|"/reset"| Reset["Lookup valid unused SHA-256 token<br/>Update scrypt password hash<br/>Mark token used + DELETE all user sessions"]

    Protected["Protected Request<br/>Authorization: Bearer token"] --> AuthHeader["SHA-256(token) -> JOIN sessions & users<br/>Check expires_at > now"]
    AuthHeader -->|"Valid"| Touch["UPDATE sessions.last_seen_at"]
    AuthHeader -->|"Missing / Expired"| E401B["401 UnauthorizedError"]
```

**Security guarantees:**
- Plaintext session tokens and password-reset tokens are **never persisted**; only their `SHA-256` digests are stored in SQL.
- Passwords use `node:crypto` `scryptSync` with per-user 16-byte random salts and `timingSafeEqual` verification.
- Password resets invalidate **every** active session for that user (`deleteAllSessionsForUser`).

---

## 4. Account and Device Management Module

**Location:** `backend/src/modules/account/` (`account.routes.js`, `account.service.js`, `user.repository.js`)

Owns user identity, security preferences, active device management, and clean cascading deletion.

```mermaid
flowchart LR
    Auth["Authenticated Context<br/>(user, sessionId)"] --> Routes["account.routes.js<br/>(/api/me*)"]

    Routes -->|"GET /api/me"| Profile["Return publicUser(user)<br/>(strips password_hash)"]
    Routes -->|"PATCH /api/me"| UpdProf["Validate Name/Email<br/>Check email conflict -> UPDATE users"]
    Routes -->|"PATCH /api/me/preferences"| Prefs["Toggle tracking & preview flags"]
    Routes -->|"POST /api/me/change-password"| ChgPw["Verify current scrypt<br/>Validate new != current<br/>Update hash + DELETE other sessions"]
    Routes -->|"GET or DELETE /api/me/sessions*"| Sess["List user sessions (mark current)<br/>Revoke 1 session or all others"]
    Routes -->|"DELETE /api/me"| DelAcc["Fetch owned link codes<br/>DELETE user (ON DELETE CASCADE)<br/>Purge cache keys: link:code"]
```

**Key behavior:**
- `DELETE /api/me` relies on `ON DELETE CASCADE` to clean up `sessions`, `links`, `clicks`, `reset_tokens`, and `webhooks`, then explicitly removes cached redirect entries from Upstash Redis (`cache.del('link:' + code)`).
- Foreign session IDs in `DELETE /api/me/sessions/:id` are scoped with `WHERE id = ? AND user_id = ?` so one user cannot affect another user's session.

---

## 5. Links and Redirect Engine

**Location:** `backend/src/modules/links/` (`links.routes.js`, `links.service.js`, `redirect.routes.js`, `link.repository.js`)

Divided into **Authenticated Management Routes** (`/api/links*`, `/api/export.csv`) and the **Public Hot Redirect Path** (`GET /:code`).

```mermaid
flowchart TB
    subgraph Manage["Link Management (Authenticated)"]
        Create["POST /api/links<br/>(url, alias, title, label)"] --> ValidateUrl["assertValidHttpUrl<br/>(Blocks localhost, private IPv4/IPv6,<br/>hex/int IPs, credentials, javascript:)"]
        ValidateUrl --> CodeGen{"Custom alias?"}
        CodeGen -->|"Yes"| CheckAlias["3-24 chars [a-zA-Z0-9-_]<br/>Not in RESERVED_CODES<br/>Check uniqueness (409 if taken)"]
        CodeGen -->|"No"| RandCode["Generate 7-char randomCode()<br/>Loop until unique"]
        CheckAlias --> SaveLink["INSERT INTO links"]
        RandCode --> SaveLink
        SaveLink -.->|"Async fail-open"| HookCreate["webhookService.emit('link.created')"]

        Delete["DELETE /api/links/:id"] --> OwnCheck["Verify user_id ownership<br/>(404 if foreign)"] --> DelDb["DELETE link + cache.del('link:' + code)"]
        Export["GET /api/export.csv"] --> CsvSafe["safeCsvCell()<br/>Neutralizes = + - @ tab CR formula injection"]
    end

    subgraph Redirect["Public Redirect Path (GET /:code)"]
        Hit["GET /:code"] --> CacheLookup{"CachePort.get('link:' + code)"}
        CacheLookup -->|"Hit"| UrlGuard
        CacheLookup -->|"Miss"| DbFetch["linkRepo.findRedirectTarget(code)<br/>(JOIN users for tracking & preview)"]
        DbFetch -->|"Found"| CacheSet["CachePort.set(key, link, TTL 300s)"]
        CacheSet --> UrlGuard{"Link exists &<br/>isSafeRedirectUrl?"}
        DbFetch -->|"Not Found"| Html404["404 HTML Page<br/>(Strict CSP)"]
        UrlGuard -->|"No"| Html404
        UrlGuard -->|"Yes"| Track{"owner.tracking == true?"}
        Track -->|"Yes"| RecordClick["Parse User-Agent -> browser, os<br/>INSERT INTO clicks<br/>Emit 'click.recorded' webhook"]
        Track -->|"No"| PreviewCheck
        RecordClick --> PreviewCheck{"owner.preview == true?"}
        PreviewCheck -->|"Yes"| HtmlPreview["200 HTML Preview Page<br/>(Escaped title/URL, Strict CSP)"]
        PreviewCheck -->|"No"| Redir302["302 Found -> Location: target.url<br/>Cache-Control: no-store"]
    end
```

---

## 6. Analytics Engine

**Location:** `backend/src/modules/analytics/` (`analytics.routes.js`, `analytics.service.js`, `click.repository.js`)

Computes real-time metrics from append-only click events stored in `clicks`, without demo seed data or stale pre-computed counters.

```mermaid
flowchart LR
    Req["GET /api/analytics<br/>(days=7|14|30, tz=offsetMin)"] --> Svc["analytics.service.js"]

    Svc -->|"Promise.all"| Q1["linkRepo.listForUser(userId)"]
    Svc -->|"Promise.all"| Q2["clickRepo.listForUserSince(days - 1)"]
    Svc -->|"Promise.all"| Q3["clickRepo.countForUserBetween(2*days - 1, days - 1)"]
    Svc -->|"Promise.all"| Q4["clickRepo.listRecentForUser(limit = 10)"]

    Q1 --> Compute["In-Memory Aggregation Engine"]
    Q2 --> Compute
    Q3 --> Compute
    Q4 --> Compute

    Compute --> KPI["Summary KPIs<br/>(totalUrls · totalClicks · clicksInRange<br/>previousClicks · growthPercent · avgPerDay)"]
    Compute --> Trend["Daily Trend Array<br/>(Zero-filled 7 / 14 / 30 days + bestDay)"]
    Compute --> TZ["Timezone-Shifted Distributions<br/>(tz clamped -720..840 min:<br/>24 Hourly + 7 Weekday Buckets)"]
    Compute --> Breakdowns["Dimension Breakdowns<br/>(Browsers · OS · Referrer Host · Top 5 Links)"]
```

---

## 7. Webhooks Module

### Webhooks Module (`backend/src/modules/webhooks/`)

Provides push-based, HMAC-signed event notifications (`link.created`, `click.recorded`) without slowing down link creation or redirects.

```mermaid
flowchart LR
    Reg["POST /api/webhooks<br/>(url, events)"] --> Check["assertValidHttpUrl (SSRF guard)<br/>Max 5 webhooks / user<br/>Validate allowed events"]
    Check --> Secret["Generate whsec_ token<br/>Store in webhooks<br/>Return secret ONCE"]

    Trigger["Domain Event<br/>(link.created · click.recorded)"] --> Lookup["List matching user webhooks"]
    Lookup --> Sign["Compute HMAC-SHA256<br/>hmac(secret, timestamp + '.' + body)"]
    Sign --> Deliver["Promise.allSettled POST (5s timeout)<br/>Headers: X-Shortly-Event, X-Shortly-Timestamp,<br/>X-Shortly-Signature: sha256=..."]
    Deliver --> FailOpen["Fail-Open<br/>(Receiver errors never block redirects)"]
```

---

## 8. Database and Cache Layer

**Locations:** `backend/src/db/` (`index.js`, `sqliteAdapter.js`, `neonAdapter.js`) & `backend/src/cache/` (`index.js`, `upstashCache.js`, `nullCache.js`)

Both storage and caching follow the **Port / Adapter** and **Factory** patterns so services never depend on SQL dialect specifics or Redis availability.

```mermaid
flowchart TB
    Services["Domain Repositories & Services"] --> DbPort["DatabasePort<br/>(kind · init · get · all · run)"]
    Services --> CachePort["CachePort<br/>(kind · get · set · del · ping)"]

    DbPort -->|"dbPath or no DATABASE_URL"| Sqlite["sqliteAdapter.js<br/>Node built-in node:sqlite (DatabaseSync)<br/>WAL mode · foreign_keys = ON<br/>Local file or :memory:"]
    DbPort -->|"DATABASE_URL set"| Neon["neonAdapter.js<br/>Translates table names -> shortly_*<br/>Converts datetime() -> now() + interval<br/>Rewrites ? -> $1..$n + RETURNING id<br/>POST https://host/sql"]

    CachePort -->|"UPSTASH_REDIS_REST_* set"| Upstash["upstashCache.js<br/>Upstash REST API (GET/SET EX 300/DEL/PING)<br/>Fail-open catch -> falls back to DB"]
    CachePort -->|"Unconfigured"| NullC["nullCache.js<br/>Null Object Pattern<br/>(get -> null, set/del -> no-op)"]
```

### Entity-Relationship (ER) Diagram

On **SQLite** (dev/test), tables are `users`, `sessions`, `links`, `clicks`, `reset_tokens`, `webhooks`. On **Neon Postgres** (prod), `neonAdapter.js` maps them to `shortly_*` tables automatically.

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

### Indexes and Cascade Behavior

| Table | Key Indexes | Foreign Key Cascade |
| --- | --- | --- |
| `users` | `email` (unique, case-insensitive) | Root entity |
| `sessions` | `token_hash` (unique), `(user_id)`, `(expires_at)` | `user_id -> users(id) ON DELETE CASCADE` |
| `links` | `code` (unique, case-insensitive), `(user_id)`, `(user_id, created_at DESC)` | `user_id -> users(id) ON DELETE CASCADE` |
| `clicks` | `(link_id, created_at)` | `link_id -> links(id) ON DELETE CASCADE` |
| `reset_tokens` | `token_hash` (unique) | `user_id -> users(id) ON DELETE CASCADE` |
| `webhooks` | `(user_id)` | `user_id -> users(id) ON DELETE CASCADE` |

---

## 9. Third-Party Services and Deployment Topology

Shortly keeps external runtime dependencies minimal: the backend uses **zero external database or Redis npm drivers** (communicating with Neon Postgres and Upstash Redis over native `fetch` HTTPS APIs, and SQLite via Node.js built-in `node:sqlite`).

```mermaid
flowchart TB
    User["End Users & Link Visitors"] -->|"HTTPS"| Vercel

    subgraph VercelCloud["Third-Party Hosting: Vercel"]
        Vercel["React 19 + Vite Frontend + BFF Gateway<br/>(Env: server-only BACKEND_URL)"]
    end

    subgraph RenderCloud["Third-Party Hosting: Render / Docker"]
        Render["Node.js 22+ API Container<br/>(Dockerfile: node:22-alpine, Port 4000)"]
    end

    subgraph ManagedData["Managed Third-Party Data & Cache"]
        NeonDB[("Neon Serverless Postgres<br/>backend/sql/schema.sql<br/>HTTPS POST /sql")]
        UpstashRedis[("Upstash Serverless Redis<br/>HTTPS REST API<br/>Header: Bearer Token")]
    end

    subgraph DevLocal["Test Runner (:memory:)"]
        LocalSQLite[("In-memory node:sqlite<br/>Used only by npm test")]
        NullCache["NullCache (In-Process No-Op)"]
    end

    WebhookDest["External Third-Party Webhook Consumers<br/>(Customer / Automation Endpoints)"]

    Vercel -->|"Server-to-Server HTTPS<br/>(Hides Render Origin)"| Render
    Render -->|"Prod DB"| NeonDB
    Render -->|"Prod Cache (Fail-Open)"| UpstashRedis
    Render -.->|"Dev / Test Fallback"| LocalSQLite
    Render -.->|"No Redis Fallback"| NullCache
    Render -.->|"Outbound HTTPS POST<br/>HMAC-SHA256 Signed (5s timeout)"| WebhookDest
```

### Third-Party Integration Matrix

| Integration | Role | Protocol & Auth | Failure / Fallback Behavior | Env Config |
| --- | --- | --- | --- | --- |
| **Vercel** | Hosts `frontend/` UI, OG assets, & BFF proxy | HTTPS / Edge headers | Proxy returns `504` on 25s timeout, `502` if backend is down | `BACKEND_URL` |
| **Render / Docker** | Hosts `backend/` Node.js 22+ API (`render.yaml`, `Dockerfile`) | HTTPS / Port `4000` | Stateless container; cold-start tolerated by 25s proxy timeout | `PORT`, `NODE_ENV`, `CORS_ORIGIN` |
| **Neon Postgres** | Production relational database (`shortly_*` schema) | HTTPS `POST https://host/sql` + `Neon-Connection-String` | Falls back to local `node:sqlite` when `DATABASE_URL` is unset | `DATABASE_URL` |
| **Upstash Redis** | Production redirect cache (`link:code`, 300s TTL) | HTTPS REST `POST` + `Authorization: Bearer` | **Fail-open** — errors silently fall back to DB reads | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| **Webhook Receivers** | User-configured external event consumers | HTTPS `POST` + `X-Shortly-Signature` (`HMAC-SHA256`) | **Fail-open** — `5s` `AbortSignal.timeout`, never blocks redirects | Registered per user via `/api/webhooks` |

---

## 10. SOLID Principles and Design Patterns

### SOLID Principles Applied

| Principle | Plain Meaning | Where Shortly Uses It |
| --- | --- | --- |
| **S — Single Responsibility** | One module/file, one job | `*.routes.js` = HTTP I/O, `*.service.js` = domain rules, `*.repository.js` = SQL, `shared/` = pure helpers. |
| **O — Open / Closed** | Extend without editing callers | Add a new DB/cache adapter, `AppError` subclass, or route factory in `protectedRoutes`. |
| **L — Liskov Substitution** | Interchangeable adapters | `sqliteAdapter` and `neonAdapter` share `{ kind, init, get, all, run }`; `upstashCache` and `nullCache` share `{ kind, get, set, del, ping }`. |
| **I — Interface Segregation** | Minimal injected dependencies | `createLinksRoutes({ linksService })` receives only links; `createRedirectRoutes` receives only `{ linkRepo, clickRepo, cache, webhookService }`. |
| **D — Dependency Inversion** | Depend on injected ports | `app.js` wires concrete adapters into repositories and services; tests pass `:memory:` SQLite with zero mocks. |

### Design Patterns Used

| Pattern | Location | Purpose |
| --- | --- | --- |
| **Composition Root / DI** | `backend/src/app.js` | Wires adapters -> repos -> services -> routes cleanly with zero global state. |
| **Factory** | `createDb()`, `createCache()`, `createApp()`, `create*Service()` | Encapsulates environment-based instantiation. |
| **Adapter** | `db/sqliteAdapter.js`, `db/neonAdapter.js`, `cache/upstashCache.js` | Normalizes SQLite, Neon HTTP SQL, and Upstash REST behind uniform interfaces. |
| **Null Object** | `cache/nullCache.js` | Eliminates `if (redis)` checks across services when Redis is unconfigured. |
| **Repository** | `modules/*/*.repository.js` | Isolates parameterized SQL queries from domain logic. |
| **BFF Proxy** | `frontend/src/lib/proxyCore.js` & `api/gateway.js` | Keeps `BACKEND_URL` private on the server while keeping browser calls same-origin. |
| **Facade** | `frontend/src/services/api.js` | Centralizes `fetch`, Bearer auth headers, timeouts, and friendly error mapping. |
| **Cache-Aside** | `modules/links/redirect.routes.js` | Check Redis -> miss -> query DB -> populate Redis (300s) -> invalidate on link/account delete. |
| **Fail-Open** | `cache/upstashCache.js`, `modules/webhooks/webhook.service.js` | Redis or slow webhook receivers never break redirects or link creation. |

---

## 11. Security Checklist and Scaling Roadmap

### Security Controls

- **Password & Token Crypto:** `scryptSync` with 16-byte random salt + `timingSafeEqual`; 32-byte random Bearer & reset tokens stored exclusively as `SHA-256` hashes.
- **Rate Limiting & Payload Bounds:** Global limiter (`180 req / 1 min / IP`), auth limiter (`30 req / 15 min / IP`), 64 KB request body cap, URL length `<= 2048`, and traversal/null-byte blocking.
- **SSRF & XSS Protection:** `assertValidHttpUrl` blocks `localhost`, private IPv4/IPv6 ranges, numeric/hex IP obfuscation, embedded credentials, and non-HTTP(S) schemes (including `javascript:`). Preview HTML responses escape content and enforce `default-src 'none'`.
- **CSV & Data Isolation:** `safeCsvCell` neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`); foreign link/session/webhook IDs return `404` without leaking cross-account metadata.
- **Production Hardening:** Reset tokens are omitted from `/api/auth/forgot` responses when `NODE_ENV=production`; HSTS, CSP, COOP, and `X-Frame-Options: DENY` headers are enforced.

### Scaling Roadmap

| Growth Trigger | Next Architectural Step |
| --- | --- |
| High redirect read volume | Enable Upstash Redis (`UPSTASH_REDIS_REST_*`) and tune cache TTLs |
| Large `clicks` table scans | Add daily rollup tables or Postgres read replicas for `analytics.service.js` |
| Production forgot-password emails | Inject an email provider adapter (e.g., Resend / Postmark) into `auth.service.js` |
| Independent redirect scaling | Extract `redirect.routes.js` + `db/` + `cache/` into a standalone edge/redirect service |
| High webhook throughput | Offload `webhookService.emit()` to a durable queue (e.g., Upstash QStash / worker queue) |
