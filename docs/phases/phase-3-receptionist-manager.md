# Phase 3 — Receptionist & Manager Flows

## Purpose
Deliver job intake and inspection flows: create/edit jobs (OPEN), manager inspection data, accessories, quotation, job card printing, and status progression to `STOCK_CONFIRMED`.

## Inputs
- Phases 1–2 outputs (auth, layout, infrastructure).
- PRD receptionist/manager requirements and job status flow.
- DB tables: `clients`, `vehicles`, `jobs`.

## Outputs
- API for job creation, editing, viewing, status moves up to `STOCK_CONFIRMED`.
- Manager inspection endpoints and job card render.
- UI pages for Receptionist and Manager dashboards with required fields/visibility rules.

## Files to Create
- API: jobs router (create, update-open, list/search, detail, inspection update, status advance, job card HTML renderer).
- Client: receptionist job form, job list with limited columns, manager inspection form, accessories checklist UI, job card print view.
- Shared: status transition helper enforcing forward-only.

## DB Tables Used
- `clients`, `vehicles`, `jobs`

## API Endpoints
- `POST /jobs` — create job with client+vehicle+problem_description; status=`OPEN`.
- `PATCH /jobs/{jobId}` — edit receptionist fields; allowed only when status=`OPEN`.
- `GET /jobs` — list/search; fields limited per role.
- `GET /jobs/{jobId}` — detail with role-based projection.
- `PATCH /jobs/{jobId}/inspection` — manager inputs (work_to_be_performed, team_name, expected_release_date, accessories, outside_work_description/price, quotation).
- `POST /jobs/{jobId}/status` — advance through `OPEN->INSPECTED->AWAITING_STOCK->STOCK_CONFIRMED`.
- `GET /jobs/{jobId}/job-card` — HTML template for printing (mechanic fields blank).

## UI Pages
- Receptionist dashboard: create/edit job (OPEN only), search/list with columns (job id, client, plate, status, created_at).
- Manager dashboard: inspection form, accessories checklist, quotation view, status advance controls, job card print action.
- Shared status badge and history link.

## Validation Rules
- Required: client name/phone, plate, brand/model/color, manufacture_year 1900–2100, mileage >=0, engine/chassis, problem_description non-empty.
- Manager fields optional except where specified; outside_work_price >=0 when provided.
- Status forward-only; reject edits when status != `OPEN` for receptionist fields.
- Job card must include mandatory fields and no price fields.

## Role Permissions
- Receptionist: create/edit job in `OPEN`, view limited job list/status; no prices/stock/labour/invoice.
- Manager: inspection inputs, accessories, quotation, status moves through `STOCK_CONFIRMED`, print job card; read-only stock/labour/costs.

## Common Mistakes
- Allowing receptionist edits after `OPEN`.
- Showing prices or stock to receptionist.
- Skipping status steps or allowing backward moves.
- Adding mechanic as a system user (mechanic is paper-only).

## COMPLETION CHECKLIST (yes/no)
- Job create/edit works only in `OPEN`? ( )
- Status transitions enforced forward-only to `STOCK_CONFIRMED`? ( )
- Job card prints required fields, no prices? ( )
- Role-based field visibility correct (receptionist limited)? ( )
