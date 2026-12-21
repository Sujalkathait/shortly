/** Repository isolating SQL queries for the webhooks table. */
export function createWebhookRepository(db) {
  return {
    listForUser: userId =>
      db.all(
        `SELECT id, url, events, created_at FROM webhooks WHERE user_id = ? ORDER BY id DESC`,
        userId,
      ),
    listTargetsForUser: userId =>
      db.all(`SELECT id, url, secret, events FROM webhooks WHERE user_id = ?`, userId),
    countForUser: async userId => {
      const row = await db.get(`SELECT COUNT(*) AS n FROM webhooks WHERE user_id = ?`, userId)
      return Number(row?.n || 0)
    },
    findByIdForUser: (id, userId) =>
      db.get(`SELECT id FROM webhooks WHERE id = ? AND user_id = ?`, id, userId),
    async create({ userId, url, secret, events }) {
      const info = await db.run(
        `INSERT INTO webhooks (user_id, url, secret, events) VALUES (?, ?, ?, ?)`,
        userId, url, secret, events,
      )
      return db.get(
        `SELECT id, url, events, created_at FROM webhooks WHERE id = ?`,
        Number(info.lastInsertRowid),
      )
    },
    deleteForUser: (id, userId) =>
      db.run(`DELETE FROM webhooks WHERE id = ? AND user_id = ?`, id, userId),
  }
}
