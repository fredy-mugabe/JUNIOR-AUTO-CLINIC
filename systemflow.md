# System Flow — Garage Management System (J.A.C)

This document describes the **overall system workflow**, **data flow between modules**, **features and functionalities**, **user roles and responsibilities**, **business rules and restrictions**, and **status flows and dependencies** for the Junior Auto Clinic Garage Management System.

---

## 1. Overall System Workflow

### 1.1 High-Level Flow

The system is a **role-based garage management application** where a repair job moves through stages handled by different roles:

```
Login (session-based) → Role Dashboard → Job-Centric Actions → Real-Time Data
```

- **Client**: React SPA (Vite) at `http://localhost:5173` (or `WEB_URL`).
- **API**: Node.js (Express) at `http://localhost:4000` (or `PORT`).
- **Database**: PostgreSQL on Supabase; single shared database; no local cache — every action fetches fresh data.

### 1.2 End-to-End Job Lifecycle

1. **Receptionist** (or Manager): Creates a job with client, vehicle, and problem description → status **OPEN**.
2. **Receptionist**: Can edit job details **only while status = OPEN**.
3. **Manager**: Inspects the vehicle, fills work to be performed, team, expected release date, accessories checklist, quotation fields → advances status to **INSPECTED**, then **AWAITING_STOCK**.
4. **Manager**: Prints **Job Card** (worksheet) for the mechanic.
5. **Store Keeper**: When status is **AWAITING_STOCK**, issues stock to the job (from catalog or outside items); stock is deducted; status advances to **STOCK_CONFIRMED**.
6. **Accountant**: Sets labour/costs, optionally overrides line prices, generates **Invoice** (Real or Estimated) → status **INVOICED**.
7. **Accountant**: Records payments on the invoice → job status becomes **PARTIALLY_PAID** or **PAID** (synced from invoice payment).
8. **Accountant**: Can export history (Excel/PDF), and perform monthly deletion under strict rules.

---

## 2. Data Flow Between Modules

### 2.1 Architecture Overview

| Layer        | Technology        | Responsibility |
|-------------|-------------------|----------------|
| **Frontend** | React (Vite), Tailwind | Role dashboards, forms, print views, history with column toggles |
| **API**      | Express (Node.js) | REST endpoints, session auth, role checks, validation, status/lock enforcement |
| **Database** | PostgreSQL (Supabase) | Schema, FKs, triggers (status forward-only, lock after invoice, negative stock, price immutability) |

### 2.2 Request Flow

- **Auth**: `POST /auth/login` → session cookie (`garage.sid`) → `requireAuth` / `requireRole` on protected routes.
- **Jobs**: Create/update/list/detail via `/jobs`; field projection by role (`projectJobFields`).
- **Inspection**: Manager uses `PATCH /jobs/:jobId/inspection` and `POST /jobs/:jobId/status` for transitions up to STOCK_CONFIRMED.
- **Stock**: Store Keeper uses `/stock/stock-items`, `/stock/stock-movements`, `/stock/jobs/:jobId/stock` (issue/update).
- **Quotations**: Manager uses `/jobs/:jobId/quotation` and `/quotations/:id/items` (CRUD); one quotation per job; DRAFT → FINAL (locked by DB).
- **Accountant**: Uses `/accountant/jobs/:jobId/costs`, `/accountant/jobs/:jobId/stock-pricing`, `/accountant/jobs/:jobId/invoice`, `/accountant/invoices`, `/accountant/invoices/:id/payment`, `/accountant/history`, `/accountant/history/export`, `DELETE /accountant/history`.

### 2.3 Key Data Dependencies

- **Job** → `client_id`, `vehicle_id`; job owns `job_stock`, `job_costs`; one or more `invoices` per job (Real + optional Estimate).
- **Stock**: `stock_items` (name, category, unit_price set at creation); `stock_movements` (IN/OUT) for balance; `job_stock` links job to items with `unit_price` (from stock or manual for OUTSIDE); accountant can set `accountant_unit_price` / `accountant_line_total` before invoicing.
- **Invoice**: Generated from job stock + job_costs; VAT 18%; payment fields only mutable after creation; one invoice per job can be **active_for_payment** (drives job status PAID/PARTIALLY_PAID/INVOICED).
- **Quotation**: One per job; items in `quotation_items` (STOCK/LABOR/EXTERNAL); used for Estimated invoice and printable “Estimated Invoice”.

---

## 3. Features and Functionalities

### 3.1 By Role

| Role          | Main features |
|---------------|----------------|
| **Receptionist** | Register job, search jobs, edit vehicle/job (OPEN only), track status; no prices/stock/invoice. |
| **Manager**      | Inspection, accessories check, quotation (create/edit items, set FINAL), assign team, print Job Card; read-only stock/labour/costs; no invoicing or payment. |
| **Store Keeper** | Stock catalog (add items with unit price), IN/OUT movements, issue stock to job (STOCK or OUTSIDE), adjust quantities before invoice; no price change on issued lines; no invoice view. |
| **Accountant**   | Job costs (labour/fixed, outside), stock line price overrides, generate Real/Estimated invoice, record payments, invoice print, history, export (Excel/PDF), monthly deletion (with rules), repair job-invoice status sync, accountant overrides log. |

### 3.2 Cross-Cutting Features

- **Authentication**: Session-based (express-session); login, logout, session check; cookie `garage.sid`, credentials include.
- **Real-time visibility**: No cache; list/detail/stock/costs/invoice fetched per action.
- **Print**: Job Card (Manager) and Invoice (Accountant) as HTML; browser print (no PDF server dependency).
- **History**: Filters (month, status, plate), optional “exclude outside items”; role-based column visibility; export includes hidden columns.
- **Export/Delete**: Accountant only; export filtered or full history; deletion once per 2 months, blocked if any unpaid/partially paid job exists, requires confirmation.

---

## 4. User Roles and Responsibilities

### 4.1 Receptionist

- **Inputs**: Client name, phone, address (optional); vehicle plate, brand, model, color, manufacture year, mileage, engine number/type, chassis number; problem description; accessories checklist (optional).
- **Can do**: Create job, edit job (only when status = OPEN), view job list and status.
- **Cannot**: See prices, stock, labour, or invoice; edit after inspection.

### 4.2 Garage Manager

- **Inputs**: Work to be performed, team name, expected release date; accessories checklist; outside work description/price; quotation (and quotation items: STOCK/LABOR/EXTERNAL).
- **Can do**: Inspect job, update inspection (OPEN or INSPECTED), advance status to INSPECTED → AWAITING_STOCK → STOCK_CONFIRMED; print Job Card.
- **Can see**: All receptionist data; stock and costs read-only.
- **Cannot**: Edit stock, generate invoice, confirm payment.

### 4.3 Store Keeper

- **Inputs**: Stock items (name, category, quantity, unit price at creation); IN/OUT movements; job stock issue (item + quantity, source STOCK or OUTSIDE).
- **Can do**: Issue stock to job (status AWAITING_STOCK), adjust quantity/note on job stock before invoicing; manage catalog and movements.
- **Cannot**: Change unit price on issued job lines; see invoice.

### 4.4 Accountant

- **Inputs**: Labour (hours + rate or fixed amount), outside costs, job costs; optional per-line price overrides on job_stock; invoice generation (Real or Estimate); amount paid; export options; deletion confirmation.
- **Can do**: Full read; edit costs and pricing before invoice; generate invoice; update payment; print invoice; export; monthly deletion (under rules); log overrides in `accountant_edits`; repair job-invoice status sync.
- **Restrictions**: After INVOICED, only payment-related data and job status (derived from invoice) change; deletion blocked if unpaid/partially paid jobs exist and only once per 2 months.

---

## 5. Business Rules and Restrictions

### 5.1 Job Status

- **Forward-only**: OPEN → INSPECTED → AWAITING_STOCK → STOCK_CONFIRMED → INVOICED → PARTIALLY_PAID → PAID (no backward or skip; enforced by API and DB trigger).
- **Role ownership**: Manager: up to STOCK_CONFIRMED; Store Keeper: STOCK_CONFIRMED; Accountant: INVOICED and payment status (via invoice only).

### 5.2 Edits and Locking

- **Job (receptionist fields)**: Editable only when status = OPEN.
- **Inspection**: Editable when status OPEN or INSPECTED.
- **Job stock**: No new/update after job is INVOICED; Store Keeper cannot change `unit_price` on existing lines (DB trigger).
- **Job costs**: No update after job is INVOICED (DB trigger).
- **Invoice**: After creation, only `amount_paid`, `balance_due`, `payment_status` are updatable; totals locked (DB trigger).
- **Quotation**: When status = FINAL, quotation and items are locked (DB triggers).

### 5.3 Stock

- **Unit price**: Set only when creating `stock_items`; when issuing from STOCK, `unit_price` is copied to `job_stock` and is immutable by Store Keeper; Accountant can set `accountant_unit_price` / `accountant_line_total` before invoicing.
- **Negative stock**: Prevented on OUT movements (API + DB trigger).
- **Job stock issue**: Allowed only when job status = AWAITING_STOCK (API).

### 5.4 Invoice and Payment

- **VAT**: Fixed 18%.
- **Payment**: Amount paid cannot decrease; payment status derived from amount paid vs grand total (UNPAID / PARTIALLY_PAID / PAID).
- **Job status sync**: When updating invoice payment, the job’s status is set from the **active_for_payment** invoice (INVOICED / PARTIALLY_PAID / PAID). Direct job status change to payment status when an invoice exists is blocked.
- **Multiple invoices**: One REAL and one ESTIMATE per job; only one invoice per job is active for payment (unique partial index).

### 5.5 History and Deletion

- **Deletion**: Manual, Accountant only; allowed at most once every 2 months; blocked if any job is INVOICED or PARTIALLY_PAID; requires explicit confirmation; last deletion tracked (e.g. via `accountant_edits`).
- **Export**: Always available (e.g. until table empty); export can include all columns including hidden ones.

---

## 6. Status Flows and Dependencies

### 6.1 Job Status Diagram

```
OPEN
  │ (Manager: inspection done)
  ▼
INSPECTED
  │ (Manager: ready for parts)
  ▼
AWAITING_STOCK
  │ (Store Keeper: stock issued and confirmed)
  ▼
STOCK_CONFIRMED
  │ (Accountant: generate invoice)
  ▼
INVOICED
  │ (Accountant: record payment via invoice)
  ├──► PARTIALLY_PAID ──► PAID
  └──► PAID
```

### 6.2 Allowed Status Transitions (API + DB)

| Current       | Next allowed                          | Who        |
|---------------|----------------------------------------|------------|
| OPEN          | INSPECTED                              | Manager    |
| INSPECTED     | AWAITING_STOCK                         | Manager    |
| AWAITING_STOCK| STOCK_CONFIRMED                        | Store Keeper |
| STOCK_CONFIRMED | INVOICED                             | Accountant (via create invoice) |
| INVOICED      | PARTIALLY_PAID, PAID                   | Accountant (via invoice payment) |
| PARTIALLY_PAID| PAID                                   | Accountant (via invoice payment) |
| PAID          | —                                      | —         |

### 6.3 Invoice and Job Status Sync

- Creating an invoice sets job status to **INVOICED**.
- Updating **amount_paid** on the **active_for_payment** invoice recalculates payment_status and updates the **job** status to INVOICED / PARTIALLY_PAID / PAID accordingly.
- Direct `POST /jobs/:jobId/status` with newStatus INVOICED / PARTIALLY_PAID / PAID is **rejected** when an invoice exists for that job (to avoid desync).

### 6.4 Quotation and Estimated Invoice

- Manager creates/edits quotation (DRAFT); can set status to FINAL (then locked).
- One quotation per job (unique on `job_id`).
- Accountant can generate an **ESTIMATE** invoice from the quotation totals; Real invoice is from job_stock + job_costs.
- Both Real and Estimated invoices can exist for the same job; only one is active for payment.

---

## 7. API Route Summary

| Method | Path | Purpose | Auth |
|--------|------|---------|------|
| POST   | /auth/login | Login | — |
| POST   | /auth/logout | Logout | Auth |
| GET    | /auth/session | Session | Auth |
| POST   | /jobs | Create job | Receptionist, Manager |
| PATCH  | /jobs/:jobId | Edit job (OPEN only) | Receptionist, Manager |
| GET    | /jobs | List jobs (filters, role projection) | All roles |
| GET    | /jobs/:jobId | Job detail (role projection) | All roles |
| PATCH  | /jobs/:jobId/inspection | Manager inspection | Manager |
| POST   | /jobs/:jobId/status | Advance status | Role per transition |
| GET    | /jobs/:jobId/job-card | Job Card HTML | Manager |
| GET    | /jobs/:jobId/quotation | Get quotation + items | Manager, StoreKeeper, Accountant |
| POST   | /jobs/:jobId/quotation | Create/update quotation | Manager |
| POST   | /quotations/:id/items | Add quotation item | Manager |
| PATCH  | /quotations/:id/items/:itemId | Edit quotation item | Manager |
| DELETE | /quotations/:id/items/:itemId | Delete quotation item | Manager |
| GET    | /quotations/:id/estimated-invoice | Estimated invoice HTML | Manager, StoreKeeper, Accountant |
| POST   | /stock/stock-items | Create stock item | Store Keeper |
| GET    | /stock/stock-items | List stock items + balance | StoreKeeper, Manager, Accountant |
| POST   | /stock/stock-movements | IN/OUT movement | Store Keeper |
| GET    | /stock/stock-movements | List movements | StoreKeeper, Accountant, Manager |
| GET    | /stock/jobs/:jobId/stock | List job stock | StoreKeeper, Manager, Accountant |
| POST   | /stock/jobs/:jobId/stock | Issue stock to job | Store Keeper |
| PATCH  | /stock/jobs/:jobId/stock/:id | Update job stock (qty/note) | Store Keeper |
| PATCH  | /accountant/jobs/:jobId/costs | Upsert job costs | Manager, Accountant |
| PATCH  | /accountant/jobs/:jobId/stock-pricing | Accountant line overrides | Accountant |
| GET    | /accountant/jobs/:jobId/details | Full job for invoice | Manager, Accountant |
| POST   | /accountant/jobs/:jobId/invoice | Generate Real/Estimate invoice | Accountant |
| GET    | /accountant/invoices | List invoices | Auth (role projection) |
| GET    | /accountant/invoices/:invoiceId | Invoice detail | Auth |
| PATCH  | /accountant/invoices/:invoiceId/payment | Update payment | Accountant |
| PATCH  | /accountant/invoices/:invoiceId/select-for-payment | Set active for payment | Accountant |
| GET    | /accountant/invoices/:invoiceId/print | Invoice HTML | Accountant |
| POST   | /accountant/accountant-edits | Log override | Accountant |
| GET    | /accountant/history | History (filters, role projection) | Auth |
| POST   | /accountant/history/export | Export (Excel/PDF) | Accountant |
| DELETE | /accountant/history | Monthly deletion | Accountant |
| POST   | /accountant/repair-status-sync | Sync job status from invoice | Accountant |

---

## 8. Database Entities (Summary)

- **users**: id, username, password_hash, role (enum).
- **clients**: id, name, phone, address.
- **vehicles**: id, client_id, plate_number, brand, model, color, manufacture_year, mileage, engine_number_or_type, chassis_number.
- **jobs**: id, client_id, vehicle_id, problem_description, work_to_be_performed, team_name, expected_release_date, accessories (9 booleans + notes), outside_work_*, quotation, status (enum), created_at, updated_at, confirmed_at.
- **stock_items**: id, name, category, unit_price.
- **stock_movements**: id, stock_item_id, job_id (optional), movement_type (IN/OUT), quantity, note.
- **job_stock**: id, job_id, stock_item_id (nullable), item_name, quantity, unit_price, source (STOCK/OUTSIDE), accountant_unit_price, accountant_line_total.
- **job_costs**: id, job_id (unique), labour_hours, labour_hourly_rate, outside_costs, various_costs, labour_cost, external_cost, optional outside_cost_description (if migrated).
- **quotations**: id, job_id (unique), status (DRAFT/FINAL), notes, labour_total, external_total, subtotal, vat_amount, grand_total, created_by.
- **quotation_items**: id, quotation_id, stock_item_id (nullable), type (STOCK/LABOR/EXTERNAL), description, quantity, unit_price, line_total.
- **invoices**: id, invoice_number, job_id, invoice_date, subtotal, vat_rate (18), vat_amount, grand_total, amount_paid, balance_due, payment_status, invoice_type (REAL/ESTIMATE), active_for_payment, confirmed_at.
- **accountant_edits**: id, accountant_user_id, job_id, entity_name, entity_id, field_name, old_value, new_value, reason.

---

## 9. Frontend Routes

| Path | Component | Allowed roles |
|------|------------|----------------|
| /login | Login | — |
| /dashboard | Dashboard (redirects by role) | All authenticated |
| /receptionist | ReceptionistDashboard | Receptionist, Manager |
| /manager | ManagerDashboard | Manager |
| /storekeeper | StorekeeperDashboard | Store Keeper |
| /accountant | AccountantDashboard | Accountant |
| / | Redirect to /dashboard | — |

---

This document reflects the application as implemented: API routes, DB schema, triggers, role permissions, and status flow. For product-level wording and feature intent, see **PRD.md**. For deployment and stack details, see **architecture.md** and **api-spec.md**.
