# Phase 4 — Store Keeper Flows

## Purpose
Manage stock catalog, movements, and issuing items to jobs (including outside items) while enforcing price immutability and negative stock prevention before invoicing.

## Inputs
- Phases 1–3 outputs (auth, jobs, status flow up to `STOCK_CONFIRMED`).
- PRD storekeeper requirements.
- DB tables: `stock_items`, `stock_movements`, `job_stock`, `jobs`.

## Outputs
- API for stock item creation, stock movements, job stock issue/update, and stock views.
- UI for stock dashboard, job stock issuance, outside items toggle, and balances.

## Files to Create
- API: stock router (stock items create/list, stock movements IN/OUT, job stock create/update with source=STOCK/OUTSIDE, stock balance computation).
- Client: stock dashboard (catalog + balances), job stock form with dropdown items, outside items toggle, movement history list.
- Shared: price fetch helper from stock items; negative stock guard integration.

## DB Tables Used
- `stock_items`, `stock_movements`, `job_stock`, `jobs`

## API Endpoints
- `POST /stock-items` — create stock item with unit_price set at creation.
- `GET /stock-items` — list items with balances.
- `POST /stock-movements` — IN/OUT adjustments; prevent negative on OUT.
- `POST /jobs/{jobId}/stock` — issue stock to job (source=STOCK uses stock_item_id; source=OUTSIDE uses free-text item_name).
- `PATCH /jobs/{jobId}/stock/{id}` — update quantity/note before invoicing; unit_price immutable.
- `GET /stock-movements` — history with outside items toggle.

## UI Pages
- Stock dashboard: add stock item, view balances, movement log with filters/month toggle.
- Job stock issuance screen: select job, choose item (dropdown), quantity, notes; outside item entry path.
- Outside items view toggle integrated in history.

## Validation Rules
- quantity >0; unit_price >=0 at creation; manufacture not applicable.
- Status must be < `INVOICED` for any job stock change.
- Prevent negative stock on OUT movements.
- unit_price cannot change after issue; outside items must not mix with stock balances.

## Role Permissions
- StoreKeeper: full create/update on stock entities; cannot view invoices or edit job details.
- Manager read-only awareness of stock; Accountant read-only for costing; Receptionist no stock access.

## Common Mistakes
- Allowing price edits on issued job stock.
- Mixing outside items into stock balances.
- Ignoring status lock after `INVOICED`.
- Not blocking negative stock on OUT.

## COMPLETION CHECKLIST (yes/no)
- Stock item creation sets immutable unit_price? ( )
- Negative stock prevention verified? ( )
- Job stock issue/update blocked after `INVOICED`? ( )
- Outside items separated and visible via toggle? ( )
