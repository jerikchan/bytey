CREATE TABLE IF NOT EXISTS speaking_attempts (
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 take TEXT NOT NULL, qid TEXT NOT NULL, version INTEGER NOT NULL,
 mode TEXT NOT NULL, created INTEGER NOT NULL, ms INTEGER NOT NULL,
 pauses INTEGER NOT NULL, original TEXT NOT NULL,
 transcript TEXT, report TEXT,
 PRIMARY KEY(member,take)
);
CREATE INDEX IF NOT EXISTS speaking_history ON speaking_attempts(member,qid,version,mode,created DESC);
CREATE TABLE IF NOT EXISTS speaking_usage (
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 take TEXT NOT NULL, phase TEXT NOT NULL, started INTEGER NOT NULL,
 day TEXT NOT NULL, units INTEGER NOT NULL, status TEXT NOT NULL,
 PRIMARY KEY(member,take,phase)
);
CREATE INDEX IF NOT EXISTS speaking_budget ON speaking_usage(day,member,phase);
