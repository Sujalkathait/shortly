import { ValidationError } from './errors.js'

export const RESERVED_CODES = new Set([
  'api', 'graphql', 'login', 'signup', 'dashboard', 'create', 'manage', 'analytics', 'settings',
  'admin', 'health', 'assets', 'favicon.ico', 'robots.txt', '_next',
])

export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''))

export function assertValidName(name) {
  const trimmed = String(name || '').trim()
  if (trimmed.length < 2) throw new ValidationError('Enter your name.')
  return trimmed
}

export function assertValidEmail(email) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!isEmail(normalized)) throw new ValidationError('Enter a valid email address.')
  return normalized
}

export function assertValidPassword(password, label = 'Password') {
  if (!password || String(password).length < 8) {
    throw new ValidationError(`${label} must be at least 8 characters.`)
  }
  return String(password)
}

export function assertValidHttpUrl(rawUrl) {
  let target
  try { target = new URL(String(rawUrl || '')) } catch {
    throw new ValidationError('Enter a valid URL, e.g. https://example.com')
  }
  if (!['http:', 'https:'].includes(target.protocol) || !target.hostname.includes('.')) {
    throw new ValidationError('Enter a valid URL, e.g. https://example.com')
  }
  return target
}

export function assertValidAlias(alias) {
  const code = String(alias).trim()
  if (!/^[a-zA-Z0-9-_]{3,24}$/.test(code)) {
    throw new ValidationError('Custom alias: 3–24 letters, numbers, - or _.')
  }
  if (RESERVED_CODES.has(code.toLowerCase())) {
    throw new ValidationError(`Alias “${code}” is reserved. Try another.`)
  }
  return code
}

export function titleFromUrl(url) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  const name = host.split('.')[0]
  return name.charAt(0).toUpperCase() + name.slice(1)
}
