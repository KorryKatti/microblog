-- Posts table
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  content_markdown TEXT NOT NULL,
  image_url TEXT,
  likes_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Your Name',
  author_handle TEXT NOT NULL DEFAULT '@yourhandle',
  author_avatar TEXT NOT NULL DEFAULT '/avatar.svg'
);

-- Likes table with UNIQUE constraint to prevent double voting
CREATE TABLE IF NOT EXISTS likes (
  post_id TEXT NOT NULL,
  voter_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (post_id, voter_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);