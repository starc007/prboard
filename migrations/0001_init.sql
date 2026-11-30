-- Applied by lib/schema.ts on first query. Idempotent because databases made
-- before the _migrations table existed already have these tables.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,           -- GitHub user id
  login TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT NOT NULL,
  access_token TEXT NOT NULL,       -- AES-GCM encrypted `repo` scope token
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,              -- sha256 of the cookie value
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS stats (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  total INTEGER NOT NULL,           -- merged PRs authored
  external INTEGER NOT NULL,        -- of those, merged in repos the user does not own
  months TEXT NOT NULL,             -- JSON: [{ total, external }] x 12
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, year)
);
CREATE INDEX IF NOT EXISTS stats_year_total ON stats(year, total DESC);
CREATE INDEX IF NOT EXISTS stats_year_external ON stats(year, external DESC);
