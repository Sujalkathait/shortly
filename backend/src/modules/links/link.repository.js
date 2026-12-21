export const linkRow = (row, baseUrl = '') => ({
  id: row.id,
  title: row.title,
  url: row.url,
  code: row.code,
  label: row.label,
  clicks: row.clicks ?? 0,
  createdAt: row.created_at,
  shortUrl: `${baseUrl}/${row.code}`,
})

/** Repository isolating SQL queries for the links table. */
export function createLinkRepository(db, baseUrl = '') {
  return {
    async listForUser(userId) {
      const rows = await db.all(
        `SELECT l.*, COUNT(c.id) AS clicks FROM links l
         LEFT JOIN clicks c ON c.link_id = l.id
         WHERE l.user_id = ? GROUP BY l.id ORDER BY l.created_at DESC, l.id DESC`,
        userId,
      )
      return rows.map(r => linkRow(r, baseUrl))
    },
    findByCode: code => db.get(`SELECT id FROM links WHERE code = ?`, code),
    async findByCodeForUser(userId, code) {
      const row = await db.get(
        `SELECT l.*, COUNT(c.id) AS clicks FROM links l
         LEFT JOIN clicks c ON c.link_id = l.id
         WHERE l.user_id = ? AND l.code = ? GROUP BY l.id`,
        userId, code,
      )
      return row ? linkRow(row, baseUrl) : null
    },
    findByIdForUser: (id, userId) =>
      db.get(`SELECT code FROM links WHERE id = ? AND user_id = ?`, id, userId),
    listCodesByUser: userId => db.all(`SELECT code FROM links WHERE user_id = ?`, userId),
    findRedirectTarget: code =>
      db.get(
        `SELECT l.*, u.tracking, u.preview FROM links l
         JOIN users u ON u.id = l.user_id WHERE l.code = ?`,
        code,
      ),
    async create({ userId, title, url, code, label }) {
      const info = await db.run(
        `INSERT INTO links (user_id, title, url, code, label) VALUES (?, ?, ?, ?, ?)`,
        userId, title, url, code, label,
      )
      const row = await db.get(`SELECT * FROM links WHERE id = ?`, Number(info.lastInsertRowid))
      return linkRow({ ...row, clicks: 0 }, baseUrl)
    },
    deleteForUser: (id, userId) =>
      db.run(`DELETE FROM links WHERE id = ? AND user_id = ?`, id, userId),
  }
}
