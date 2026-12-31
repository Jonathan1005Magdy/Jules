-- Wish Book schema (Neon project: wishbook / nameless-sun-98729238, database: neondb)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS wishes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Anonymous',
  goal TEXT NOT NULL,
  interests TEXT[] NOT NULL DEFAULT '{}',
  profile_url TEXT,
  profile_platform TEXT,
  budget TEXT NOT NULL DEFAULT 'Any',
  vibe TEXT NOT NULL DEFAULT 'Cozy',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gift_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  why TEXT NOT NULL DEFAULT '',
  price_hint TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Gift',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wishes_created ON wishes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gifts_wish ON gift_items(wish_id, sort_order);
