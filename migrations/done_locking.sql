-- Migration: DONE-based locking workflow timestamps
-- Adds immutable per-role completion timestamps to jobs.
-- Run this in Supabase SQL editor (or your migration runner).

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS reception_done_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS inspection_done_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS stock_done_at TIMESTAMPTZ;

