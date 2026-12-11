-- Indonesian Full-Text Search GIN index on Article
CREATE INDEX IF NOT EXISTS "Article_fts_indonesian_idx"
ON "Article"
USING GIN (
  to_tsvector(
    'indonesian',
    coalesce(title, '') || ' ' || coalesce(excerpt, '') || ' ' || coalesce("contentText", '')
  )
);
