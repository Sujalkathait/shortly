import { fileURLToPath } from 'node:url'
import { createSqliteAdapter } from './sqliteAdapter.js'
import { createNeonAdapter } from './neonAdapter.js'

/** Factory selecting SQLite (local/test) or Neon Postgres (production). */
export function createDb({ dbPath, databaseUrl = process.env.DATABASE_URL } = {}) {
  if (dbPath) return createSqliteAdapter(dbPath)
  if (databaseUrl) return createNeonAdapter(databaseUrl)
  const path = process.env.SQLITE_PATH || process.env.SHORTLY_DB ||
    fileURLToPath(new URL('../../data/shortly.db', import.meta.url))
  return createSqliteAdapter(path)
}
