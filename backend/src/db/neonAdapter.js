import { readFileSync } from 'node:fs'

const PG_SCHEMA = readFileSync(new URL('../../sql/schema.sql', import.meta.url), 'utf8')
  .replace(/--.*$/gm, '')

function toPostgres(sql, params) {
  let out = sql
    .replace(/\b(FROM|JOIN|INTO|UPDATE)\s+(users|sessions|links|clicks|reset_tokens|webhooks)\b/g, '$1 shortly_$2')
    .replace(/datetime\('now',\s*'([+-][^']+)'\)/g, "now() + interval '$1'")
    .replace(/datetime\('now',\s*\?,\s*\?\)/g, 'now() + ?::interval + ?::interval')
    .replace(/datetime\('now',\s*\?\)/g, 'now() + ?::interval')
    .replace(/datetime\('now'\)/g, 'now()')
    .replace(/\bemail = \?/g, 'lower(email) = lower(?)')
    .replace(/\bl\.code = \?/g, 'lower(l.code) = lower(?)')
    .replace(/\bcode = \?/g, 'lower(code) = lower(?)')
  let i = 0
  out = out.replace(/\?/g, () => `$${++i}`)
  const fixed = params.map(p => p)
  if (/UPDATE shortly_users SET tracking/.test(out)) {
    fixed[0] = !!fixed[0]
    fixed[1] = !!fixed[1]
  }
  if (/^\s*INSERT INTO shortly_(users|links|sessions|clicks|reset_tokens|webhooks)\b/i.test(out) && !/RETURNING/i.test(out)) {
    out += ' RETURNING id'
  }
  return { sql: out, params: fixed }
}

/** Neon Postgres HTTP SQL adapter implementing the DatabasePort interface. */
export function createNeonAdapter(databaseUrl) {
  const host = new URL(databaseUrl).hostname.replace('-pooler', '')
  async function query(sql, params = []) {
    const translated = toPostgres(sql, params)
    const res = await fetch(`https://${host}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': databaseUrl },
      body: JSON.stringify({ query: translated.sql, params: translated.params }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.message || `Neon query failed (${res.status})`)
    const rows = (data.rows || []).map(row => {
      for (const k of Object.keys(row)) {
        if (typeof row[k] === 'string' && /^-?\d+$/.test(row[k]) && ['id', 'user_id', 'link_id', 'clicks', 'n'].includes(k)) {
          row[k] = Number(row[k])
        }
      }
      return row
    })
    rows.rowCount = data.rowCount ?? rows.length
    return rows
  }
  return {
    kind: 'postgres',
    async init() {
      for (const stmt of PG_SCHEMA.split(';').map(s => s.trim()).filter(Boolean)) {
        await query(stmt)
      }
    },
    async get(sql, ...params) { return (await query(sql, params))[0] },
    async all(sql, ...params) { return query(sql, params) },
    async run(sql, ...params) {
      const rows = await query(sql, params)
      return { lastInsertRowid: rows[0]?.id ?? null, changes: rows.rowCount ?? rows.length }
    },
  }
}
