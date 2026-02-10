# API Specification (Role-Grouped, REST)
PRD is the only source of truth. DB is Supabase/PostgreSQL (existing schema). Status is forward-only; once `INVOICED`, only payment fields may change.

## Receptionist / Manager
- `POST /jobs`
  - Purpose: create job with client + vehicle + problem description.
  - Validation: required client name/phone, plate, brand/model/color, manufacture_year 1900-2100, mileage >=0, engine/chassis, problem_description non-empty.
  - Auth: Receptionist or Manager.
- `PATCH /jobs/{jobId}`
  - Purpose: edit receptionist fields while status=`OPEN`.
  - Validation: same as create; reject if status != `OPEN`.
  - Auth: Receptionist or Manager.
- `GET /jobs`
  - Purpose: list/search jobs (id, client, plate, status, created_at, manager summary fields).
  - Validation: optional filters (status, date range, plate, client name).
  - Auth: Receptionist/Manager/StoreKeeper/Accountant (role-based field projection).
- `GET /jobs/{jobId}`
  - Purpose: fetch job detail with role-based fields.
  - Validation: jobId exists.
  - Auth: all roles; fields hidden per role.
- `PATCH /jobs/{jobId}/inspection`
  - Purpose: manager inputs (work_to_be_performed, team_name, expected_release_date, accessories checklist, outside_work_description/price/quotation).
  - Validation: status must allow forward move `OPEN -> INSPECTED`; outside_work_price >=0.
  - Auth: Manager only.
- `POST /jobs/{jobId}/status`
  - Purpose: advance status (`OPEN->INSPECTED->AWAITING_STOCK->STOCK_CONFIRMED->INVOICED->PAID/PARTIALLY_PAID`).
  - Validation: forward-only; reject skips; lock non-status fields when >=`INVOICED`.
  - Auth: Manager for inspection transitions; StoreKeeper for stock transitions; Accountant for invoiced/payment transitions.
- `GET /jobs/{jobId}/job-card`
  - Purpose: HTML job card for printing.
  - Validation: job exists; include required fields; mechanic section empty.
  - Auth: Manager (read-only).

## Store Keeper
- `POST /stock-items`
  - Purpose: create stock item with unit price set at creation.
  - Validation: name unique, category required, quantity >=0, unit_price >=0.
  - Auth: StoreKeeper.
- `POST /stock-movements`
  - Purpose: stock IN/OUT (non-job specific).
  - Validation: movement_type IN/OUT, quantity >0; prevent negative stock on OUT.
  - Auth: StoreKeeper.
- `POST /jobs/{jobId}/stock`
  - Purpose: issue stock to job (from stock) or outside items.
  - Validation: job status < `INVOICED`; quantity >0; source=STOCK requires stock_item_id; unit_price auto-fetched for stock source; outside source ignores stock_item_id.
  - Auth: StoreKeeper.
- `PATCH /jobs/{jobId}/stock/{id}`
  - Purpose: adjust quantity/note before invoicing.
  - Validation: status < `INVOICED`; unit_price immutable.
  - Auth: StoreKeeper.
- `GET /stock-items` / `GET /stock-movements`
  - Purpose: view stock catalog and movement history with balances.
  - Auth: StoreKeeper/Accountant (read-only); Manager read-only for awareness.

## Accountant
- `PATCH /jobs/{jobId}/costs`
  - Purpose: set labour_hours, labour_hourly_rate, outside_costs, various_costs.
  - Validation: all >=0; status < `INVOICED`.
  - Auth: Accountant.
- `POST /jobs/{jobId}/invoice`
  - Purpose: generate invoice; calculate VAT 18%, totals, set status `INVOICED`.
  - Validation: subtotal >=0; VAT fixed 18%; balance due >=0; prevent edits to locked fields after creation.
  - Auth: Accountant.
- `PATCH /invoices/{invoiceId}/payment`
  - Purpose: update amount_paid, payment_status (`UNPAID/PARTIALLY_PAID/PAID`).
  - Validation: amount_paid >=0; payment_status consistent with balance; only payment fields mutable post-invoice.
  - Auth: Accountant.
- `GET /invoices` / `GET /invoices/{invoiceId}`
  - Purpose: list/view invoices; show totals and payment status.
  - Auth: Accountant; read-only projections for other roles (no prices for Receptionist/StoreKeeper).
- `POST /accountant-edits`
  - Purpose: log manual overrides (entity/field old→new, reason).
  - Validation: entity_name, field_name non-empty; ties to job_id when applicable.
  - Auth: Accountant.
- `GET /history`
  - Purpose: paginated history with column toggle metadata; supports filters, month view, outside item toggle.
  - Auth: all roles; columns limited per role; includes export options.
- `POST /history/export`
  - Purpose: export current filter to Excel/PDF (all/filtered, hidden columns included).
  - Validation: format in {excel,pdf}; must include export options.
  - Auth: Accountant (others read-only access per role if allowed by policy).
- `DELETE /history`
  - Purpose: monthly manual deletion.
  - Validation: allowed once per 2 months; blocked if unpaid/partially paid jobs exist; requires confirmation + prior export flag.
  - Auth: Accountant only.

## Common Validation Rules (applied across endpoints)
- Status forward-only; reject backward or skipped transitions.
- After `INVOICED`, block all non-payment edits.
- Negative stock prevented on OUT; unit_price immutable after issue.
- Required text fields trimmed, non-empty; numeric fields non-negative; manufacture_year 1900–2100.
- Real-time reads; responses reflect current DB without cache.

## Authorization Summary
- Receptionist: create/update job (OPEN), view limited job list/details.
- Manager: inspection fields, accessories, quotation, job card printing, status to INSPECTED/AWAITING_STOCK/STOCK_CONFIRMED.
- Store Keeper: stock items/movements, job stock issue/update before invoicing; cannot view invoices or change prices after issue.
- Accountant: full read/write, invoices, payments, exports, deletions, overrides logging.
