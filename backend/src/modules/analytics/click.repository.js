/** Repository isolating SQL queries for the clicks table. */
export function createClickRepository(db) {
  return {
    record: ({ linkId, browser, os, referrer }) =>
      db.run(
        `INSERT INTO clicks (link_id, browser, os, referrer) VALUES (?, ?, ?, ?)`,
        linkId, browser, os, referrer,
      ),
    recordSeeded: ({ linkId, browser, os, referrer, dayOffset, hourOffset }) =>
      db.run(
        `INSERT INTO clicks (link_id, browser, os, referrer, created_at)
         VALUES (?, ?, ?, ?, datetime('now', ?, ?))`,
        linkId, browser, os, referrer, dayOffset, hourOffset,
      ),
    listForUserSince: (userId, sinceInterval) =>
      db.all(
        `SELECT c.* FROM clicks c JOIN links l ON l.id = c.link_id
         WHERE l.user_id = ? AND c.created_at >= datetime('now', ?)`,
        userId, sinceInterval,
      ),
    async countForUserBetween(userId, startInterval, endInterval) {
      const row = await db.get(
        `SELECT COUNT(*) AS n FROM clicks c JOIN links l ON l.id = c.link_id
         WHERE l.user_id = ? AND c.created_at >= datetime('now', ?) AND c.created_at < datetime('now', ?)`,
        userId, startInterval, endInterval,
      )
      return Number(row?.n || 0)
    },
    async countForUserSince(userId, sinceInterval) {
      const row = await db.get(
        `SELECT COUNT(*) AS n FROM clicks c JOIN links l ON l.id = c.link_id
         WHERE l.user_id = ? AND c.created_at >= datetime('now', ?)`,
        userId, sinceInterval,
      )
      return Number(row?.n || 0)
    },
    listRecentForUser: (userId, limit = 10) =>
      db.all(
        `SELECT c.browser, c.os, c.referrer, c.created_at, l.title, l.code FROM clicks c
         JOIN links l ON l.id = c.link_id WHERE l.user_id = ?
         ORDER BY c.created_at DESC LIMIT ?`,
        userId, limit,
      ),
  }
}
