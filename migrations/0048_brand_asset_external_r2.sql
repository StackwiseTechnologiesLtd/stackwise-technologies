-- Brand assets can live in R2 or behind an external link instead of Neon
-- bytea, so Aetheri/Opsis files can leave the repo without bloating Neon.
-- Idempotent.
ALTER TABLE brand_guideline_assets
  ADD COLUMN IF NOT EXISTS external_url TEXT;
ALTER TABLE brand_guideline_assets
  ADD COLUMN IF NOT EXISTS r2_key TEXT;
ALTER TABLE brand_guideline_assets
  ALTER COLUMN data DROP NOT NULL;
