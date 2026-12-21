import { createUpstashCache } from './upstashCache.js'
import { createNullCache } from './nullCache.js'

/** Factory returning Upstash Redis cache when configured, or NullCache otherwise. */
export function createCache({
  url = process.env.UPSTASH_REDIS_REST_URL,
  token = process.env.UPSTASH_REDIS_REST_TOKEN,
} = {}) {
  if (url && token) return createUpstashCache({ url, token })
  return createNullCache()
}
