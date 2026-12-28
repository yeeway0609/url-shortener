-- 代碼不分大小寫：go.yeeway.dev/CV 和 /cv 是同一條
CREATE TABLE links (
  slug TEXT PRIMARY KEY COLLATE NOCASE,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_clicked_at INTEGER
);
CREATE INDEX links_created_at ON links (created_at DESC);
