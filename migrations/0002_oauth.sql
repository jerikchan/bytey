CREATE TABLE IF NOT EXISTS oauth_accounts (
  provider TEXT NOT NULL CHECK(provider IN ('github','google')),
  subject TEXT NOT NULL,
  member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  PRIMARY KEY(provider, subject),
  UNIQUE(member, provider)
);
CREATE TABLE IF NOT EXISTS oauth_attempts (
  state TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  provider TEXT NOT NULL,
  intent TEXT NOT NULL,
  member TEXT,
  session_hash TEXT,
  initial_progress TEXT,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS oauth_expiry ON oauth_attempts(expires);
