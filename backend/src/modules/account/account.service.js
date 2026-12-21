import { ConflictError, UnauthorizedError, ValidationError } from '../../shared/errors.js'
import { hashPassword, verifyPassword } from '../../shared/crypto.js'
import { assertValidEmail, assertValidName, assertValidPassword } from '../../shared/validate.js'
import { publicUser } from './user.repository.js'

/** Application service for account profile, password, preferences, and sessions. */
export function createAccountService({ userRepo, authRepo, linkRepo, cache }) {
  return {
    getProfile: user => publicUser(user),

    async updateProfile(user, { name, email }) {
      const nextName = name ? assertValidName(name) : user.name
      const nextEmail = email ? assertValidEmail(email) : user.email
      if (await userRepo.findEmailConflict(nextEmail, user.id)) {
        throw new ConflictError('That email is already used by another account.')
      }
      await userRepo.updateProfile(user.id, { name: nextName, email: nextEmail })
      return publicUser(await userRepo.findById(user.id))
    },

    async changePassword(user, sessionId, { currentPassword, newPassword }) {
      if (!verifyPassword(String(currentPassword || ''), user.password_hash)) {
        throw new UnauthorizedError('Current password is incorrect.')
      }
      assertValidPassword(newPassword, 'New password')
      if (newPassword === currentPassword) {
        throw new ValidationError('New password must be different from your current password.')
      }
      await userRepo.updatePassword(user.id, hashPassword(newPassword))
      await authRepo.deleteOtherSessions(user.id, sessionId)
      return { message: 'Password changed. Other devices have been signed out.' }
    },

    async updatePreferences(user, { tracking, preview }) {
      const nextTracking = tracking === undefined ? user.tracking : tracking ? 1 : 0
      const nextPreview = preview === undefined ? user.preview : preview ? 1 : 0
      await userRepo.updatePreferences(user.id, { tracking: nextTracking, preview: nextPreview })
      return { tracking: Boolean(nextTracking), preview: Boolean(nextPreview) }
    },

    async listSessions(userId, currentSessionId) {
      const rows = await authRepo.listSessionsByUser(userId)
      return rows.map(s => ({ ...s, current: s.id === currentSessionId }))
    },

    async revokeSession(userId, sessionId) {
      await authRepo.deleteSessionForUser(sessionId, userId)
      return { message: 'Session signed out.' }
    },

    async revokeOtherSessions(userId, currentSessionId) {
      await authRepo.deleteOtherSessions(userId, currentSessionId)
      return { message: 'Signed out of all other devices.' }
    },

    async deleteAccount(user, password) {
      if (!verifyPassword(String(password || ''), user.password_hash)) {
        throw new UnauthorizedError('Password is incorrect.')
      }
      const owned = await linkRepo.listCodesByUser(user.id)
      await userRepo.deleteById(user.id)
      await Promise.all(owned.map(l => cache.del(`link:${l.code.toLowerCase()}`)))
      return { message: 'Account deleted.' }
    },
  }
}
