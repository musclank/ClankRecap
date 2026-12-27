-- ClankRecap Cloud Library foundation (D1)
-- Apply only after a real authentication strategy is enabled.
-- Every library row is scoped to an authenticated owner; never expose these
-- tables through an unauthenticated endpoint.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS library_items (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(title) <= 160),
  source_type TEXT NOT NULL CHECK (length(source_type) <= 40),
  source_url TEXT CHECK (source_url IS NULL OR length(source_url) <= 2048),
  summary TEXT NOT NULL CHECK (length(summary) <= 10000),
  recap_json TEXT NOT NULL CHECK (length(recap_json) <= 50000),
  source_fingerprint TEXT CHECK (
    source_fingerprint IS NULL OR
    (length(source_fingerprint) = 16 AND source_fingerprint NOT GLOB '*[^0-9a-f]*')
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_library_items_owner_updated
  ON library_items(owner_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_library_items_owner_fingerprint
  ON library_items(owner_id, source_fingerprint);
