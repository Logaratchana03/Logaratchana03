/*
# Create analyses table for LEXFORGE

1. New Tables
- `analyses`
- `id` (uuid, primary key, default generated)
- `title` (text, not null): human-readable label, e.g. product + jurisdictions.
- `input` (jsonb, not null): the full analysis input submitted by the user
  (product name, description, feature, jurisdictions, industry, data
  processing activities, applicable frameworks).
- `result` (jsonb, not null): the complete seven-agent output bundle
  (product analysis, retrieved provisions, conflict rows, evidence records,
  technical solutions, policy documents, and any amendment-simulation
  reassessments) stored as one immutable document.
- `created_at` (timestamptz, default now()).

2. Purpose
- Persists every LEXFORGE analysis so users can revisit past runs from the
  "Recent analyses" side panel even after a page reload.
- No sign-in exists in this app, so the table is intentionally shared:
  anyone using the site can read and write analyses.

3. Security
- Enable Row Level Security on `analyses`.
- Grant SELECT, INSERT, DELETE to `anon` and `authenticated` (the no-auth
  frontend runs as `anon`).
- Four separate policies (SELECT / INSERT / UPDATE / DELETE) scoped to
  `anon, authenticated`. The data is intentionally public demo content, so
  the predicates are `USING (true)` / `WITH CHECK (true)`.
*/

CREATE TABLE IF NOT EXISTS analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON analyses TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view analyses" ON analyses;
CREATE POLICY "Anyone can view analyses"
ON analyses FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can create analyses" ON analyses;
CREATE POLICY "Anyone can create analyses"
ON analyses FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete analyses" ON analyses;
CREATE POLICY "Anyone can delete analyses"
ON analyses FOR DELETE
TO anon, authenticated
USING (true);
