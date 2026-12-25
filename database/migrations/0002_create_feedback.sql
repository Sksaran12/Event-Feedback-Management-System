-- 0002_create_feedback.sql
-- Attendee feedback: one row per accepted POST /api/feedback request.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL REFERENCES events (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  rating INTEGER NOT NULL CHECK (typeof(rating) = 'integer' AND rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (
    typeof(comment) = 'text'
    AND length(trim(comment, ' ' || char(9, 10, 11, 12, 13))) BETWEEN 1 AND 1000
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_feedback_event_created
  ON feedback (event_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_feedback_created
  ON feedback (created_at DESC, id DESC);
