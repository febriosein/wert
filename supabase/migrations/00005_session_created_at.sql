-- Record when each session started so the app can enforce the 2-hour maximum
-- session length (sessions otherwise slide forward 30 minutes on every visit).
-- Existing sessions get now(), i.e. a fresh 2-hour window.
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
