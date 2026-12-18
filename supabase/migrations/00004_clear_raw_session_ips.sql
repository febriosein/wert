-- Sessions used to store the raw client IP in `ip_hash`. New sessions store an
-- HMAC-SHA256 hex digest (64 chars). Clear any value that is not such a digest.
UPDATE public.sessions
SET ip_hash = NULL
WHERE ip_hash IS NOT NULL
  AND ip_hash !~ '^[0-9a-f]{64}$';
