import { gzipSync } from 'node:zlib'
import { AppError, ValidationError } from '../shared/errors.js'

export const MAX_BODY_BYTES = 64 * 1024

export function applySecurityHeaders(res, corsOrigin = '*') {
  res.setHeader('Access-Control-Allow-Origin', corsOrigin)
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  }
}

export const json = (res, status, data) => {
  const payload = JSON.stringify(data)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
  }
  const acceptEncoding = String(res.req?.headers?.['accept-encoding'] || '')
  if (payload.length > 1024 && /\bgzip\b/i.test(acceptEncoding)) {
    const compressed = gzipSync(payload)
    headers['Content-Encoding'] = 'gzip'
    headers['Vary'] = 'Accept-Encoding'
    res.writeHead(status, headers)
    return res.end(compressed)
  }
  res.writeHead(status, headers)
  res.end(payload)
}

export const fail = (res, status, message) => json(res, status, { error: message })

export function handleRouteError(res, err) {
  if (err instanceof AppError) return fail(res, err.statusCode, err.message)
  console.error(err)
  if (!res.headersSent) return fail(res, 500, 'Something went wrong on the server.')
}

export function readBody(req) {
  const contentLength = Number(req.headers['content-length'] || 0)
  if (contentLength > MAX_BODY_BYTES) {
    return Promise.reject(new ValidationError('Request body too large'))
  }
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

export function createRateLimiter(limit = 30, windowMs = 15 * 60_000, maxEntries = 10_000) {
  const hits = new Map()
  return req => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'local'
    const now = Date.now()
    // Periodically prune expired entries so spoofed IPs cannot exhaust memory.
    if (hits.size > maxEntries) {
      for (const [key, timestamps] of hits) {
        const fresh = timestamps.filter(t => now - t < windowMs)
        if (!fresh.length) hits.delete(key)
        else hits.set(key, fresh)
      }
      if (hits.size > maxEntries) hits.clear()
    }
    const list = (hits.get(ip) || []).filter(t => now - t < windowMs)
    if (list.length >= limit) {
      hits.set(ip, list)
      return true
    }
    list.push(now)
    hits.set(ip, list)
    return false
  }
}
