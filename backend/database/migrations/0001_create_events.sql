-- 0001_create_events.sql
-- Fictional seeded events used by the feedback form and review page.
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
  description TEXT CHECK (description IS NULL OR length(description) <= 500),
  event_date TEXT CHECK (
    event_date IS NULL
    OR (
      length(event_date) = 10
      AND event_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    )
  )
);
