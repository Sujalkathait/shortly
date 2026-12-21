const PG_SCHEMA = `
  CREATE TABLE IF NOT EXISTS shortly_users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    tracking BOOLEAN NOT NULL DEFAULT TRUE,
    preview BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS shortly_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES shortly_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    device TEXT NOT NULL DEFAULT 'Unknown device',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
  );
  CREATE TABLE IF NOT EXISTS shortly_links (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES shortly_users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL DEFAULT 'General',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS shortly_clicks (
    id SERIAL PRIMARY KEY,
    link_id INTEGER NOT NULL REFERENCES shortly_links(id) ON DELETE CASCADE,
    browser TEXT NOT NULL DEFAULT 'Unknown',
    os TEXT NOT NULL DEFAULT 'Unknown',
    referrer TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS shortly_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES shortly_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
  );
  CREATE TABLE IF NOT EXISTS shortly_webhooks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES shortly_users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    secret TEXT NOT NULL,
    events TEXT NOT NULL DEFAULT 'link.created,click.recorded',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_shortly_links_user ON shortly_links(user_id);
  CREATE INDEX IF NOT EXISTS idx_shortly_links_user_created ON shortly_links(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_shortly_links_code_lower ON shortly_links(lower(code));
  CREATE INDEX IF NOT EXISTS idx_shortly_users_email_lower ON shortly_users(lower(email));
  CREATE INDEX IF NOT EXISTS idx_shortly_clicks_link_time ON shortly_clicks(link_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_shortly_sessions_user ON shortly_sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_shortly_sessions_expires ON shortly_sessions(expires_at);
  CREATE INDEX IF NOT EXISTS idx_shortly_webhooks_user ON shortly_webhooks(user_id);
`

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
