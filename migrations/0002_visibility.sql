-- Public share of each count. Private = total - public.
ALTER TABLE stats ADD COLUMN public_total INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stats ADD COLUMN public_external INTEGER NOT NULL DEFAULT 0;
-- Old rows have no public split yet. Mark them stale so they resync on next visit.
UPDATE stats SET updated_at = 0;
