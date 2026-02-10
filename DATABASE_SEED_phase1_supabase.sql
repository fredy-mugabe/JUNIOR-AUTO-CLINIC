-- DATABASE_SEED_phase1_supabase.sql
-- Optional demo data for Phase 1 on Supabase/PostgreSQL.
-- PRD does not define default users or sample data; adjust/delete as needed.

-- Create one user for each role (for local testing only).
-- Password hashes are placeholders; replace with real hashes per your auth implementation.

INSERT INTO users (username, password_hash, role)
VALUES
  ('receptionist_demo', 'REPLACE_WITH_HASH', 'RECEPTIONIST'),
  ('manager_demo',      'REPLACE_WITH_HASH', 'MANAGER'),
  ('storekeeper_demo',  'REPLACE_WITH_HASH', 'STOREKEEPER'),
  ('accountant_demo',   'REPLACE_WITH_HASH', 'ACCOUNTANT')
ON CONFLICT (username) DO NOTHING;

