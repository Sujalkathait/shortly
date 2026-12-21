import { ConflictError, UnauthorizedError, ValidationError } from '../../shared/errors.js'
import { hashPassword, newToken, sha256, verifyPassword } from '../../shared/crypto.js'
import { parseUserAgent } from '../../shared/userAgent.js'
import { assertValidEmail, assertValidName, assertValidPassword } from '../../shared/validate.js'
import { publicUser } from '../account/user.repository.js'

/** Application service handling authentication, sessions, and password resets. */
export function createAuthService({ userRepo, authRepo, seedDemo, isProduction }) {
  async function issueSession(userId, userAgent) {
    const token = newToken()
    const { device } = parseUserAgent(userAgent)
    const sessionId = await authRepo.createSession({
      userId,
      tokenHash: sha256(token),
      device,
    })
    return { token, sessionId }
  }

  return {
    async signup({ name, email, password, userAgent }) {
      const validName = assertValidName(name)
      const validEmail = assertValidEmail(email)
      const validPassword = assertValidPassword(password)
      if (await userRepo.findByEmail(validEmail)) {
        throw new ConflictError('An account with this email already exists.')
      }
      const user = await userRepo.create({
        name: validName,
        email: validEmail,
        passwordHash: hashPassword(validPassword),
      })
      const session = await issueSession(user.id, userAgent)
      return { user: publicUser(user), ...session }
    },

    async login({ email, password, userAgent }) {
      const user = await userRepo.findByEmail(String(email || '').trim().toLowerCase())
      if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
        throw new UnauthorizedError('Email or password is incorrect.')
      }
      const session = await issueSession(user.id, userAgent)
      return { user: publicUser(user), ...session }
    },

    async demoLogin({ userAgent }) {
      const user = await seedDemo()
      const session = await issueSession(user.id, userAgent)
      return { user: publicUser(user), ...session }
    },

    async forgotPassword(email) {
      const user = await userRepo.findByEmail(String(email || '').trim().toLowerCase())
      let resetToken
      if (user) {
        resetToken = newToken()
        await authRepo.createResetToken({ userId: user.id, tokenHash: sha256(resetToken) })
      }
      return {
        message: 'If an account exists for that email, a password reset link has been sent.',
        ...(!isProduction && resetToken ? { resetToken } : {}),
      }
    },

    async resetPassword({ token, password }) {
      assertValidPassword(password)
      const row = await authRepo.findValidResetToken(sha256(String(token || '')))
      if (!row) throw new ValidationError('Reset link is invalid or has expired.')
      await userRepo.updatePassword(row.user_id, hashPassword(password))
      await authRepo.markResetTokenUsed(row.id)
      await authRepo.deleteAllSessionsForUser(row.user_id)
      return { message: 'Password updated. Please log in again.' }
    },

    async logout(sessionId) {
      await authRepo.deleteSessionById(sessionId)
      return { message: 'Logged out.' }
    },

    async authenticateHeader(authorizationHeader) {
      const header = authorizationHeader || ''
      const token = header.startsWith('Bearer ') ? header.slice(7) : null
      if (!token) return null
      const row = await authRepo.findActiveSessionUser(sha256(token))
      if (!row) return null
      await authRepo.touchSession(row.session_id)
      return { user: row, sessionId: row.session_id }
    },
  }
}
