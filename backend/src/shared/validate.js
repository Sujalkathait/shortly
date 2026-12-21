import { ValidationError } from './errors.js'

export const RESERVED_CODES = new Set([
  'api', 'graphql', 'login', 'signup', 'dashboard', 'create', 'manage', 'analytics', 'settings',
  'admin', 'health', 'assets', 'favicon.ico', 'robots.txt', 'sitemap.xml', '_next',
])

const PRIVATE_IP_PATTERNS = [
  /^0\./,
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
]

function isPrivateOrLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!host || host === 'localhost' || host === '0.0.0.0' || host === '::1') return true
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) return true
  if (PRIVATE_IP_PATTERNS.some(re => re.test(host))) return true
  // IPv6 link-local / unique-local
  if (/^(fe80:|fc|fd)/i.test(host)) return true
  // Numeric / hex IP obfuscation (e.g. http://2130706433 or http://0x7f000001)
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) return true
  return false
}

export const isEmail = value => {
  const s = String(value || '')
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
}

export function assertValidName(name) {
  const trimmed = String(name || '').trim()
  if (trimmed.length < 2) throw new ValidationError('Enter your name.')
  if (trimmed.length > 80) throw new ValidationError('Name must be 80 characters or fewer.')
  return trimmed
}

export function assertValidEmail(email) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!isEmail(normalized)) throw new ValidationError('Enter a valid email address.')
  return normalized
}

export function assertValidPassword(password, label = 'Password') {
  const value = String(password || '')
  if (value.length < 8) {
    throw new ValidationError(`${label} must be at least 8 characters.`)
  }
  if (value.length > 128) {
    throw new ValidationError(`${label} must be 128 characters or fewer.`)
  }
  return value
}

export function assertValidHttpUrl(rawUrl) {
  const input = String(rawUrl || '').trim()
  if (!input || input.length > 2048) {
    throw new ValidationError('Enter a valid URL (max 2048 characters).')
  }
  let target
  try { target = new URL(input) } catch {
    throw new ValidationError('Enter a valid URL, e.g. https://example.com')
  }
  if (!['http:', 'https:'].includes(target.protocol)) {
    throw new ValidationError('Only http:// and https:// URLs are allowed.')
  }
  if (target.username || target.password) {
    throw new ValidationError('URLs with embedded credentials are not allowed.')
  }
  if (isPrivateOrLocalHost(target.hostname) || !target.hostname.includes('.')) {
    throw new ValidationError('Private, local, or invalid destination URLs are not allowed.')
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

export function safeCsvCell(value) {
  const str = String(value ?? '')
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${neutralized.replace(/"/g, '""')}"`
}
