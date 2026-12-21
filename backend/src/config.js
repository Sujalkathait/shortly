import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Load backend/.env (preferred) or workspace-root .env when present locally.
if (process.env.NODE_ENV !== 'test' && typeof process.loadEnvFile === 'function') {
  const envPaths = [
    fileURLToPath(new URL('../.env', import.meta.url)),
    fileURLToPath(new URL('../../.env', import.meta.url)),
  ]
  for (const envPath of envPaths) {
    if (existsSync(envPath)) {
      try { process.loadEnvFile(envPath) } catch { /* preserve existing env */ }
    }
  }
}

export const config = {
  port: Number(process.env.PORT || 4000),
  baseUrl: process.env.SHORTLY_BASE_URL || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  isProduction: process.env.NODE_ENV === 'production',
}
