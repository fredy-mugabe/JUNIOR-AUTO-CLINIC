-- Migration: Invoice selection (Estimated vs Real) for Accountant
-- Run this in your SQL editor (e.g. Supabase SQL Editor) to enable choosing between Estimated and Real invoice for payment.
-- Required before using "Generate Estimated Invoice" or "Select for Payment" in the Accountant dashboard.
-- One invoice can be "active" per job; only the active one affects payment status and history.

-- 1. Drop existing UNIQUE constraint on job_id (allows multiple invoices per job)
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_job_id_key;

-- 2. Add UNIQUE(job_id, invoice_type) - at most one REAL and one ESTIMATE per job
ALTER TABLE invoices ADD CONSTRAINT invoices_job_id_type_unique UNIQUE (job_id, invoice_type);

-- 3. Add active_for_payment - only one true per job; that invoice drives payment status/totals
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS active_for_payment BOOLEAN NOT NULL DEFAULT false;

-- 4. Ensure invoice_type column exists (may already exist)
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS invoice_type VARCHAR(20) NOT NULL DEFAULT 'REAL';

-- 5. Enforce only one active invoice per job (create index before backfill)
DROP INDEX IF EXISTS invoices_one_active_per_job;
CREATE UNIQUE INDEX invoices_one_active_per_job ON invoices(job_id) WHERE active_for_payment = true;

-- 6. Backfill: exactly one active per job (most recent invoice per job)
UPDATE invoices SET active_for_payment = false;
WITH chosen AS (
  SELECT DISTINCT ON (job_id) id FROM invoices ORDER BY job_id, created_at DESC
)
UPDATE invoices SET active_for_payment = true WHERE id IN (SELECT id FROM chosen);
