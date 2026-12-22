# Shortly — Simple Architecture Guide

This file explains **how Shortly is designed** in plain, simple English so it is easy to understand, maintain, and explain in an interview or demo.

---

## 1. Architecture Style

Shortly is a **loosely coupled full-stack app**:

- **`frontend/` (Next.js App Router)** handles **only UI and user interaction**.
- **`backend/` (Node.js)** handles **only rules, security, caching, and database**.
- They communicate **only through HTTP** (`REST /api/*`, `GraphQL /graphql`, and `GET /:code`).

Why this is good:
- You can deploy `frontend/` and `backend/` separately (or swap the frontend to mobile later).
- Inside `backend/`, code is organized as a **modular monolith** — simple to run and debug, with clean module boundaries so it never becomes spaghetti code.

---

## 2. How Each Backend Layer Works

Every request follows one straight line:

```text
Request -> Router -> Route Handler -> Service -> Repository -> DB / Cache
```

| Layer | Folder | Simple Job | What It Must NOT Do |
| --- | --- | --- | --- |
| **Composition Root** | `backend/src/app.js` | Creates adapters, repos, services, and connects them | Handle HTTP logic directly |
| **Router** | `backend/src/http/router.js` | CORS, security headers, picks the right handler | Run SQL or business rules |
| **Routes** | `modules/*/*.routes.js` | Reads HTTP input, calls service, returns JSON status | Write SQL or password hashing |
| **Services** | `modules/*/*.service.js` | Business rules (check alias, hash password, calc trends) | Read `req`/`res` or write raw SQL |
| **Repositories** | `modules/*/*.repository.js` | SQL queries only, returns clean JS objects | Return HTTP status codes |
| **Adapters** | `db/` and `cache/` | Talks to SQLite, Neon Postgres, or Upstash Redis | Know about users or links rules |
| **Shared Helpers** | `shared/` | Pure helpers (`crypto`, `errors`, `userAgent`, `validate`) | Depend on DB or HTTP |

**Backend modules:**
- `auth/` — signup, login, sessions, password reset
- `account/` — profile, change password, preferences, active devices, delete account
- `links/` — create/list/delete/export links + `GET /:code` redirect
- `analytics/` — click recording, trend charts, browser/OS/referrer stats
- `graphql/` — `/graphql` endpoint reusing the **same** services as REST
- `webhooks/` — HMAC-signed webhook registration & event delivery (`link.created`, `click.recorded`)

---

## 3. How the Frontend Is Organized

`frontend/` uses **feature-based folders** (Next.js App Router):

- `src/app/` — Next.js entry files (`layout.jsx`, `page.jsx`, `globals.css`)
- `src/features/` — one folder per screen (`auth/`, `dashboard/`, `links/`, `analytics/`, `settings/`)
- `src/components/` — reusable UI (`Logo`, `TrendChart`, `PageBoundary`)
- `src/layout/` — app shell (`Sidebar`, `Topbar`)
- `src/hooks/` — reusable data hook (`useAnalytics.js`)
- `src/services/api.js` — single place that calls the backend (`fetch`, Bearer token, error handling)

---

## 4. SOLID Principles (In Plain English)

| Principle | Simple Meaning | Where Shortly Uses It |
| --- | --- | --- |
| **S — Single Responsibility** | One file, one job | `*.routes.js` = HTTP, `*.service.js` = rules, `*.repository.js` = SQL, `shared/` = helpers. |
| **O — Open / Closed** | Easy to add new things without breaking old code | Add a new DB/cache adapter, a new error class extending `AppError`, or a new route module in `protectedRoutes`. |
| **L — Liskov Substitution** | Interchangeable parts act the same way | `sqliteAdapter` and `neonAdapter` have the same methods (`init`, `get`, `all`, `run`). Same for `upstashCache` and `nullCache`. |
| **I — Interface Segregation** | Only pass what a module actually needs | `createLinksRoutes({ linksService })` gets only links; `createRedirectRoutes({ linkRepo, clickRepo, cache })` gets only what redirects need. |
| **D — Dependency Inversion** | Depend on injected abstractions, not hardcoded imports | `backend/src/app.js` injects DB, cache, repos, and services from the outside. Tests easily plug in `:memory:` SQLite. |

---

## 5. Design Patterns Actually Used

| Pattern | Where | Why |
| --- | --- | --- |
| **Factory** | `createDb()`, `createCache()`, `createApp()`, `create*Service()` | Builds configured objects cleanly without globals. |
| **Dependency Injection** | `backend/src/app.js` | Makes modules loosely coupled and easy to test with `:memory:` SQLite. |
| **Adapter** | `db/sqliteAdapter.js`, `db/neonAdapter.js`, `cache/upstashCache.js` | Gives different tools one simple interface. |
| **Null Object** | `cache/nullCache.js` | When Redis is not configured, cache calls safely do nothing (no `if (redis)` everywhere). |
| **Repository** | `modules/*/*.repository.js` | Keeps all SQL in one place, away from business rules. |
| **Facade** | `frontend/src/services/api.js` | UI calls `api.createLink(...)` instead of repeating `fetch` headers everywhere. |
| **Cache-Aside** | `modules/links/redirect.routes.js` | Check Redis → miss → read DB → save to Redis (300s) → delete key when link is deleted. |
| **Fail-Open** | `cache/upstashCache.js` | If Redis fails, redirects keep working from the DB. |

---

## 6. Database Design (6 Tables)

1. **`users`** — account info, salted `scrypt` password hash, `tracking` and `preview` flags.
2. **`sessions`** — stores only `SHA-256` hash of each Bearer token, device info, expiry date (instant logout supported!).
3. **`links`** — original URL, unique short `code`, title, label, owner `user_id`.
4. **`clicks`** — append-only log (`link_id`, `browser`, `os`, `referrer`, `created_at`).
5. **`reset_tokens`** — single-use password reset token hashes with 1-hour expiry.
6. **`webhooks`** — user webhook endpoints, signing secrets, and subscribed event names.

**Key design choices:**
- Deleting a user automatically deletes their sessions, links, clicks, and reset tokens (`ON DELETE CASCADE`).
- Local dev & tests use **SQLite**; production uses **Neon Postgres** (via HTTP SQL API, zero extra driver).
- Indexes on `links(user_id)`, `clicks(link_id, created_at)`, and `sessions(user_id)` keep queries fast.

---

## 7. Security Checklist

- Passwords hashed with `scrypt` + random salt, verified with `timingSafeEqual`.
- Bearer session tokens are random 32-byte strings, stored only as `SHA-256` hashes.
- Changing password signs out all other devices; deleting account uses a confirmation dialog (`DELETE` + checkbox).
- Rate limiting on `/api/auth/*` (30 requests / 15 min / IP).
- SQL is parameterized everywhere (prevents SQL injection).
- URLs must be `http://` or `https://` (blocks `javascript:` XSS).
- Preview page HTML-escapes titles and URLs.
- Foreign link/session IDs return `404` (does not leak other users' data).
- Password-reset tokens are never returned in API JSON when `NODE_ENV=production`.
- Set `CORS_ORIGIN` to your frontend domain in production.

---

## 8. When to Scale Further (Roadmap)

| Trigger | Upgrade |
| --- | --- |
| High redirect traffic | Enable Upstash Redis (`UPSTASH_REDIS_REST_*`) |
| Slow analytics on huge click tables | Add a daily rollup table or Postgres read replica |
| Real forgot-password emails | Plug an email provider adapter into `auth.service.js` |
| Separate high-load redirect service | Lift `modules/links/redirect.routes.js` + `db/` + `cache/` into its own service |

---

## 9. Common Interview Questions (Short Answers)

- **Why opaque session tokens instead of JWT?**
  Opaque DB sessions allow **instant logout**, revoking a specific device, and signing out other devices when a password changes. JWTs cannot be revoked easily before expiry.
- **Why not microservices from day one?**
  Only 6 related tables exist. Microservices add network cost, extra deploys, and distributed bugs for no real benefit. Modular monolith gives clean boundaries without that cost.
- **How do you test without touching real data?**
  `createApp({ dbPath: ':memory:' })` injects an in-memory SQLite DB into the exact same services and routes (`backend/test/api.test.js`).
- **What happens if Redis goes down?**
  Redirects still work because `upstashCache` fails open and falls back to the database.
