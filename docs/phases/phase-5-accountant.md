# Phase 5 — Accountant Flows

## Purpose
Handle job costing, invoicing, payments, history export, monthly deletion controls, and audit overrides.

## Inputs
- Phases 1–4 outputs (auth, jobs, stock).
- PRD accountant requirements.
- DB tables: `job_costs`, `job_stock`, `jobs`, `stock_movements`, `invoices`, `accountant_edits`, plus `clients`/`vehicles` for display.

## Outputs
- API for costs, invoicing, payments, exports, deletions, and override logging.
- UI for accountant dashboard: costing form, invoice generation, payment update, history with column toggles/export, deletion controls.

## Files to Create
- API: accountant router (costs update, invoice create/read, payment update, history fetch, export trigger, monthly delete with rules, override logging endpoint).
- Client: costing page, invoice view/print (HTML), payment form, history page with column toggles/filter/month view/outside toggle, export and deletion confirmation flows.
- Shared: VAT calculation helper (18%), payment status helper, deletion eligibility checker.

## DB Tables Used
- `job_costs`, `job_stock`, `jobs`, `stock_movements`, `invoices`, `accountant_edits`, `clients`, `vehicles`

## API Endpoints
- `PATCH /jobs/{jobId}/costs` — set labour_hours, labour_hourly_rate, outside_costs, various_costs (all >=0) before invoicing.
- `POST /jobs/{jobId}/invoice` — generate invoice, calculate VAT 18%, totals, set status `INVOICED`; lock totals thereafter.
- `PATCH /invoices/{invoiceId}/payment` — update amount_paid and payment_status (`UNPAID/PARTIALLY_PAID/PAID`); only payment fields mutable post-invoice.
- `GET /invoices` / `GET /invoices/{invoiceId}` — read invoices (full detail for Accountant, limited projections for others).
- `POST /accountant-edits` — log override (entity/field old→new, reason).
- `GET /history` — filter/search/toggle columns and outside items; month filter.
- `POST /history/export` — export Excel/PDF; supports all rows or filtered rows; includes hidden columns.
- `DELETE /history` — monthly manual deletion; blocked if unpaid/partially paid jobs exist; blocked if executed within last 2 months; requires confirmation and prior export flag.

## UI Pages
- Costing form (inputs: labour_hours, labour_hourly_rate, outside_costs, various_costs) with validation.
- Invoice generation page with print-ready HTML template (includes required invoice contents).
- Payment update form reflecting current balance.
- History page with column toggle (right-click style), month filter, outside items toggle, export actions, and deletion control with confirmations.

## Validation Rules
- All monetary/quantity fields non-negative.
- VAT fixed at 18%; prices locked after invoicing except payment fields.
- Status forward-only; no backward moves; no edits to job/stock/costs after `INVOICED`.
- Deletion: allowed once every 2 months; blocked if any unpaid/partially paid job exists; require explicit confirmation and export performed flag.
- Exports must include hidden columns even if toggled off.

## Role Permissions
- Accountant: full read/write on costs, invoices, payments, exports, deletions, overrides logging.
- StoreKeeper/Manager/Receptionist: read-only projections as per role; no access to deletion/export actions.

## Common Mistakes
- Allowing invoice total edits after creation.
- Skipping VAT or using different rate.
- Permitting deletion when unpaid jobs exist or within 2-month window.
- Not recording overrides in `accountant_edits`.
- Hiding columns from exports contrary to PRD.

## COMPLETION CHECKLIST (yes/no)
- Costs validation enforced and blocked post-invoice? ( )
- Invoice creation locks totals, VAT at 18%? ( )
- Payments update only payment fields, status consistent with balance? ( )
- History export (all/filtered, hidden columns included) works? ( )
- Monthly deletion obeys unpaid-job and 2-month rules with confirmation? ( )
