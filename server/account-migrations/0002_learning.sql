-- One optimistic version per personal workspace. Drafts are separate and only saved on request.
CREATE TABLE workspace (
  owner TEXT NOT NULL PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision > 0),
  data TEXT NOT NULL CHECK (json_valid(data) AND length(CAST(data AS BLOB)) <= 196608),
  updated INTEGER NOT NULL
);
CREATE TABLE draft (
  owner TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  exercise TEXT NOT NULL,
  source TEXT NOT NULL CHECK (length(CAST(source AS BLOB)) <= 12288),
  revision INTEGER NOT NULL CHECK (revision > 0),
  updated INTEGER NOT NULL,
  PRIMARY KEY (owner, exercise)
);
CREATE TABLE shared_list (
  id TEXT NOT NULL PRIMARY KEY,
  owner TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  digest TEXT NOT NULL UNIQUE,
  questions TEXT NOT NULL CHECK (json_valid(questions)),
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX shared_owner ON shared_list(owner, expires);
CREATE INDEX shared_expiry ON shared_list(expires);
CREATE TABLE request_window (
  bucket TEXT NOT NULL PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX window_expiry ON request_window(expires);
