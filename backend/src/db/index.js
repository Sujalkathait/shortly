import { createSqliteAdapter } from './sqliteAdapter.js'
import { createNeonAdapter } from './neonAdapter.js'

/** Factory selecting Neon Postgres (default) or explicit in-memory SQLite (tests). */
export function createDb({ dbPath, databaseUrl = process.env.DATABASE_URL } = {}) {
  if (dbPath) return createSqliteAdapter(dbPath)
  if (databaseUrl) return createNeonAdapter(databaseUrl)
  if (process.env.SQLITE_PATH) return createSqliteAdapter(process.env.SQLITE_PATH)
  throw new Error('DATABASE_URL is required for Neon Postgres (set it in backend/.env).')
}
