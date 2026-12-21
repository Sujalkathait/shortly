export const publicUser = u => ({
  id: u.id,
  name: u.name,
  email: u.email,
  preferences: { tracking: Boolean(u.tracking), preview: Boolean(u.preview) },
})

/** Repository isolating SQL queries for the users table. */
export function createUserRepository(db) {
  return {
    findById: id => db.get(`SELECT * FROM users WHERE id = ?`, id),
    findByEmail: email => db.get(`SELECT * FROM users WHERE email = ?`, email),
    findEmailConflict: (email, excludeUserId) =>
      db.get(`SELECT id FROM users WHERE email = ? AND id != ?`, email, excludeUserId),
    async create({ name, email, passwordHash }) {
      const info = await db.run(
        `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)`,
        name, email, passwordHash,
      )
      return this.findById(Number(info.lastInsertRowid))
    },
    updateProfile: (userId, { name, email }) =>
      db.run(`UPDATE users SET name = ?, email = ? WHERE id = ?`, name, email, userId),
    updatePassword: (userId, passwordHash) =>
      db.run(`UPDATE users SET password_hash = ? WHERE id = ?`, passwordHash, userId),
    updatePreferences: (userId, { tracking, preview }) =>
      db.run(`UPDATE users SET tracking = ?, preview = ? WHERE id = ?`, tracking, preview, userId),
    deleteById: userId => db.run(`DELETE FROM users WHERE id = ?`, userId),
  }
}
