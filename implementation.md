# Implementation Plan (5 Phases)
PRD-aligned, no code here. Database is Supabase/PostgreSQL (existing). Status workflow is forward-only; `INVOICED` locks data except payment.

## Phase List & Dependency Order
1) Setup & foundations (repo structure, env, Supabase wiring, lint/format/test harness).
2) Authentication & role shell (session-based auth, role-aware layouts, nav guards).
3) Receptionist & Manager flows (jobs CRUD in `OPEN`, inspection, accessories, job card print, status to `STOCK_CONFIRMED`).
4) Store Keeper flows (stock items/movements, job stock, outside items, negative stock prevention).
5) Accountant flows (job costs, invoicing, payments, history/export, monthly deletion rules, overrides log).

## Risk Points
- Stack mismatch: PRD mandates PostgreSQL/Supabase; any MySQL switch requires clarification.
- Status enforcement: forward-only, locking after `INVOICED`; missing guards could corrupt workflow.
- Price immutability: unit_price must be frozen after issuance; outside stock separation.
- Deletion rules: monthly, unpaid-job block, two-month cooldown; must avoid accidental data loss.
- Real-time expectation: avoid stale caches; ensure immediate reads after writes.
- Printing fidelity: job card and invoice templates must reflect required fields and be print-friendly.

## Testing Checkpoints
- Phase 1: env loads Supabase URL/key; health endpoint ok; lint/test harness passes.
- Phase 2: login/logout/session renewal; role-based route protection; unauthorized access blocked.
- Phase 3: job create/edit (OPEN only), inspection, accessories, status transitions to `STOCK_CONFIRMED`; job card renders required fields.
- Phase 4: stock creation with price, stock IN/OUT (negative prevention), job stock issue/outside items, price immutability pre-invoice.
- Phase 5: cost entry validation, invoice generation (VAT 18% calc), payment updates, exports (all vs filtered), deletion rule enforcement, override audit entries.
