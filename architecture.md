# Architecture

## Stack & Deployment
- Client: React SPA (role-aware dashboards, live reads, built-in print templates for job card and invoice).
- API: Node.js (Express) with session-based authentication and role authorization.
- Database: PostgreSQL on Supabase (existing project URL/key in `database gude line.md`). PRD mandates PostgreSQL/Supabase; “MySQL” request conflicts and would require clarification before change.
- Hosting: single shared database; API exposes REST; client consumes via HTTPS.
- Real-time: no local caches; pages pull fresh data per action to reflect live state across roles.

## Module Boundaries by Role
- Receptionist: client/vehicle capture, job creation/edit (status `OPEN` only), status view (no prices/stock/labour/invoice).
- Garage Manager: inspection inputs, accessories checklist, quotation prep, team assignment, job card print; read-only stock/labour/costs; no invoicing or payment.
- Store Keeper: stock items/prices (set at creation), stock movements, job stock issuance (with price from stock), outside items logging; cannot change prices on issued jobs or view invoices.
- Accountant: job costing (labour hours/rate, outside/various costs), invoice generation (VAT 18%), payments, exports, deletions (monthly rules), override logging to `accountant_edits`; full read access.
- Shared services: authentication/session, job workflow enforcement (forward-only status, locking after invoicing), printing templates, history/export/deletion controls.
- Mechanic: paper job card only; not a system phase.

## Responsibility Separation
- UI: React role dashboards; forms enforce visibility/required fields; print views for job card/invoice; history page with column toggles/export controls.
- API: Express routers per role surface; validation, status transition checks, lock enforcement after `INVOICED`; export/deletion orchestration; audit/write to `accountant_edits`.
- DB: Supabase PostgreSQL schema (see `DATABASE_SETUP_supabase.sql`) with enums, FKs, triggers for status forward-only, lock after invoicing, negative stock prevention, unit price immutability on issued stock, and timestamp maintenance.

## Data Flow (Receptionist/Manager → Storekeeper → Accountant)
1) Receptionist creates job with client + vehicle + problem description (status `OPEN`).
2) Manager inspects, fills accessories, work plan, quotation fields; prints job card for mechanic; moves status to `INSPECTED` and onward.
3) Store Keeper issues stock to job (or outside items), stock deducted, prices from stock table; status advances through `AWAITING_STOCK` → `STOCK_CONFIRMED`.
4) Accountant confirms costs, generates invoice (`INVOICED`, VAT auto), records payments (`PAID`/`PARTIALLY_PAID`), exports and applies deletion rules.
5) History/export reflects all roles; status never moves backward.

## Authorization Boundaries
- Session-based auth; each endpoint checks role and job status gates.
- Receptionist limited to non-financial fields and `OPEN` edits.
- Manager blocked from stock/invoice/payment changes.
- Store Keeper blocked from invoice/payment and price edits post issuance; cannot change job details.
- Accountant full edit rights with override logging; deletion limited by unpaid-job and 2-month rule.
- All roles respect status forward-only; after `INVOICED`, only payment fields change.

## Error Handling & Audit Strategy
- Validation errors: per-field messages; status transition violations return clear workflow errors.
- Business rule enforcement: DB triggers + API guards for forward-only status, lock-after-invoice, negative stock prevention, price immutability, monthly deletion constraints.
- Audit: `accountant_edits` logs any accountant override; timestamps on all tables; exports encouraged before deletion.
- Observability: structured API logs (request id, user, role, action, job id), error logs with sanitized payloads. Retry-safe endpoints for idempotent operations (e.g., payment updates) via invoice/job ids.
