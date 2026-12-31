import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  remember: z.boolean().optional(),
})

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80, 'Name must be 80 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128, 'Password must be 128 characters or fewer.'),
})

export const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
})

export function parseHttpUrl(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return null
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const parsed = new URL(normalized)
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) return null
    return parsed.href
  } catch {
    return null
  }
}

export const createLinkSchema = z.object({
  url: z.string().trim().min(1, 'Please paste a URL to shorten, e.g. https://example.com')
    .refine(val => Boolean(parseHttpUrl(val)), 'Enter a valid http:// or https:// website URL.'),
  alias: z.string().trim().optional().refine(
    val => !val || /^[a-zA-Z0-9-_]{3,24}$/.test(val),
    'Custom alias must be 3–24 characters using letters, numbers, - or _.',
  ),
  title: z.string().trim().max(80, 'Title must be 80 characters or fewer.').optional(),
  label: z.string().trim().max(40, 'Label must be 40 characters or fewer.').optional(),
})

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80, 'Name must be 80 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Enter your current password.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128, 'Max 128 characters.'),
  confirmPassword: z.string().min(1, 'Confirm your new password.'),
}).refine(d => d.newPassword !== d.currentPassword, {
  message: 'New password must be different from your current password.',
  path: ['newPassword'],
}).refine(d => d.newPassword === d.confirmPassword, {
  message: 'New password and confirmation do not match.',
  path: ['confirmPassword'],
})
