-- Counters for the limits only: k is "d:<hash>" (per address and day), "m:<hash>:<minute>" or "t:<day>" (everyone).
-- The hash is salted and changes every day. Rows older than two days are deleted by the daily cron.
CREATE TABLE hits (k TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL);
CREATE INDEX hits_day ON hits (day);
