-- Shortly Neon Postgres Schema
-- Loaded automatically by backend/src/db/neonAdapter.js at startup.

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
