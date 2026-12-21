/** Repository isolating SQL queries for sessions and password reset tokens. */
export function createAuthRepository(db) {
  return {
    async createSession({ userId, tokenHash, device }) {
      const info = await db.run(
        `INSERT INTO sessions (user_id, token_hash, device, expires_at)
         VALUES (?, ?, ?, datetime('now', '+30 days'))`,
        userId, tokenHash, device,
      )
      return Number(info.lastInsertRowid)
    },
    findActiveSessionUser: tokenHash =>
      db.get(
        `SELECT s.id AS session_id, u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
        tokenHash,
      ),
    touchSession: sessionId =>
      db.run(`UPDATE sessions SET last_seen_at = datetime('now') WHERE id = ?`, sessionId),
    listSessionsByUser: userId =>
      db.all(
        `SELECT id, device, created_at, last_seen_at FROM sessions
         WHERE user_id = ? ORDER BY last_seen_at DESC`,
        userId,
      ),
    deleteSessionById: sessionId =>
      db.run(`DELETE FROM sessions WHERE id = ?`, sessionId),
    deleteSessionForUser: (sessionId, userId) =>
      db.run(`DELETE FROM sessions WHERE id = ? AND user_id = ?`, sessionId, userId),
    deleteOtherSessions: (userId, currentSessionId) =>
      db.run(`DELETE FROM sessions WHERE user_id = ? AND id != ?`, userId, currentSessionId),
    deleteAllSessionsForUser: userId =>
      db.run(`DELETE FROM sessions WHERE user_id = ?`, userId),
    createResetToken: ({ userId, tokenHash }) =>
      db.run(
        `INSERT INTO reset_tokens (user_id, token_hash, expires_at)
         VALUES (?, ?, datetime('now', '+1 hour'))`,
        userId, tokenHash,
      ),
    findValidResetToken: tokenHash =>
      db.get(
        `SELECT * FROM reset_tokens
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')`,
        tokenHash,
      ),
    markResetTokenUsed: id =>
      db.run(`UPDATE reset_tokens SET used_at = datetime('now') WHERE id = ?`, id),
  }
}
