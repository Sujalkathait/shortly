import { AppError, ValidationError } from '../shared/errors.js'

const MAX_BODY_BYTES = 64 * 1024

export const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

export const fail = (res, status, message) => json(res, status, { error: message })

export function handleRouteError(res, err) {
  if (err instanceof AppError) return fail(res, err.statusCode, err.message)
  console.error(err)
  if (!res.headersSent) return fail(res, 500, 'Something went wrong on the server.')
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let bytes = 0
    req.on('data', chunk => {
      bytes += chunk.length
      if (bytes > MAX_BODY_BYTES) {
        req.destroy()
        return reject(new ValidationError('Request body too large'))
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(new ValidationError('Invalid JSON body')) }
    })
    req.on('error', reject)
  })
}

export function createRateLimiter(limit = 30, windowMs = 15 * 60_000) {
  const hits = new Map()
  return req => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'local'
    const now = Date.now()
    const list = (hits.get(ip) || []).filter(t => now - t < windowMs)
    if (list.length >= limit) { hits.set(ip, list); return true }
    list.push(now)
    hits.set(ip, list)
    return false
  }
}
