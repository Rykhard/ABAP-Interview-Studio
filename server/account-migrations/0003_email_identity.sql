-- Allow a verified Firebase identity alongside the OAuth providers. Credentials stay with Firebase.
-- SQLite cannot expand a CHECK constraint in place. Copy all rows in the migration transaction.
CREATE TABLE account_next (
  id TEXT NOT NULL PRIMARY KEY,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt DATE,
  refreshTokenExpiresAt DATE,
  scope TEXT,
  password TEXT,
  createdAt DATE NOT NULL,
  updatedAt DATE NOT NULL,
  UNIQUE (providerId, accountId),
  UNIQUE (userId, providerId),
  CHECK (providerId IN ('google', 'github', 'firebase')),
  CHECK (accessToken IS NULL AND refreshToken IS NULL AND idToken IS NULL AND password IS NULL)
);
INSERT INTO account_next SELECT * FROM account;
DROP TABLE account;
ALTER TABLE account_next RENAME TO account;
CREATE INDEX account_userId_idx ON account(userId);
