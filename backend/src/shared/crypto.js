import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const CODE_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export const sha256 = value => createHash('sha256').update(value).digest('hex')

/** Hash a password with a per-user random salt using scrypt. */
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

/** Verify a password against a stored salt:hash string in constant time. */
export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}

export const newToken = () => randomBytes(32).toString('base64url')

export function randomCode(length = 7) {
  const bytes = randomBytes(length)
  return [...bytes].map(b => CODE_CHARS[b % CODE_CHARS.length]).join('')
}
