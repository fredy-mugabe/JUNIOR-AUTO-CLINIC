-- =============================================================================
-- seed.sql - Comprehensive Test Data for Junior Auto Clinic
-- =============================================================================
-- Run this AFTER DATABASE_SETUP_supabase.sql on a fresh database.
-- Covers: job statuses, workflows, invoices, payments, stock scenarios.
-- Create users separately: node scripts/create-test-user.js <user> password123 <ROLE>
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. CLIENTS (generic placeholders only)
-- =============================================================================
INSERT INTO clients (name, phone, address) VALUES
  ('Client 1', '000-000-0001', 'Sample Address 1'),
  ('Client 2', '000-000-0002', 'Sample Address 2'),
  ('Client 3', '000-000-0003', NULL),
  ('Client 4', '000-000-0004', 'Sample Address 4'),
  ('Client 5', '000-000-0005', 'Sample Address 5'),
  ('Client 6', '000-000-0006', 'Sample Address 6');

-- =============================================================================
-- 2. VEHICLES
-- =============================================================================
INSERT INTO vehicles (client_id, plate_number, brand, model, color, manufacture_year, mileage, engine_number_or_type, chassis_number) VALUES
  (1, 'PLATE-001', 'Toyota', 'Corolla', 'White', 2018, 45000, 'ENG-001', 'CHS-001'),
  (1, 'PLATE-002', 'Toyota', 'Hilux', 'Silver', 2020, 22000, 'ENG-002', 'CHS-002'),
  (2, 'PLATE-003', 'Honda', 'Civic', 'Black', 2019, 38000, 'ENG-003', 'CHS-003'),
  (3, 'PLATE-004', 'Nissan', 'Note', 'Blue', 2017, 62000, 'ENG-004', 'CHS-004'),
  (4, 'PLATE-005', 'Isuzu', 'D-Max', 'Red', 2021, 15000, 'ENG-005', 'CHS-005'),
  (5, 'PLATE-006', 'Mitsubishi', 'Pajero', 'Green', 2015, 89000, 'ENG-006', 'CHS-006'),
  (6, 'PLATE-007', 'Suzuki', 'Vitara', 'Grey', 2022, 8000, 'ENG-007', 'CHS-007');

-- =============================================================================
-- 3. STOCK ITEMS
-- =============================================================================
INSERT INTO stock_items (name, category, unit_price) VALUES
  ('Oil Filter',           'Filters',      25.00),
  ('Brake Pads Set',       'Brakes',       45.00),
  ('Spark Plugs Set',      'Engine',       35.00),
  ('Air Filter',           'Filters',      30.00),
  ('Engine Oil 5L',        'Lubricants',   40.00),
  ('Coolant 4L',           'Cooling',      20.00),
  ('Wheel Bearing',        'Suspension',   55.00),
  ('Battery 12V 60Ah',     'Electrical',  120.00),
  ('Timing Belt Kit',      'Engine',       85.00),
  ('Radiator Hose',        'Cooling',      18.00);

-- =============================================================================
-- 4. STOCK MOVEMENTS - IN (build inventory first; OUT requires positive balance)
-- =============================================================================
INSERT INTO stock_movements (stock_item_id, movement_type, quantity, note) VALUES
  (1, 'IN', 50, 'Initial stock'),
  (2, 'IN', 30, 'Initial stock'),
  (3, 'IN', 40, 'Initial stock'),
  (4, 'IN', 35, 'Initial stock'),
  (5, 'IN', 60, 'Initial stock'),
  (6, 'IN', 45, 'Initial stock'),
  (7, 'IN', 20, 'Initial stock'),
  (8, 'IN', 15, 'Initial stock'),
  (9, 'IN', 12, 'Initial stock'),
  (10, 'IN', 25, 'Initial stock');

-- =============================================================================
-- 5. JOBS (all statuses - insert as STOCK_CONFIRMED for 4-8, then update 4-7)
-- =============================================================================

-- Job 1: OPEN - fresh, editable by receptionist, no DONE timestamps
INSERT INTO jobs (
  client_id, vehicle_id, problem_description, status,
  created_at, updated_at
) VALUES (
  1, 1, 'Engine making unusual noise when accelerating', 'OPEN',
  now() - interval '2 hours', now()
);

-- Job 2: INSPECTED - manager filled, reception_done_at set
INSERT INTO jobs (
  client_id, vehicle_id, problem_description,
  work_to_be_performed, team_name, expected_release_date,
  acc_spare_wheel, acc_jack, acc_wheel_spanner, acc_radio, acc_side_mirrors,
  acc_headrests, acc_toolkit, acc_first_aid_kit, acc_number_plates, accessories_notes,
  outside_work_description, outside_work_price, quotation,
  status, reception_done_at,
  created_at, updated_at
) VALUES (
  2, 3, 'Brake pedal feels spongy',
  'Replace brake pads, bleed brake system', 'Team Alpha', current_date + 2,
  true, true, true, true, true, true, true, false, true, 'All accessories present',
  'Wheel alignment at external shop', 35.00, 'Estimate: 450 TZS total',
  'INSPECTED', now() - interval '1 day',
  now() - interval '3 days', now()
);

-- Job 3: AWAITING_STOCK - waiting for storekeeper
INSERT INTO jobs (
  client_id, vehicle_id, problem_description,
  work_to_be_performed, team_name, expected_release_date,
  acc_spare_wheel, acc_jack, acc_wheel_spanner, acc_radio, acc_side_mirrors,
  acc_headrests, acc_toolkit, acc_first_aid_kit, acc_number_plates, accessories_notes,
  outside_work_description, outside_work_price, quotation,
  status, reception_done_at, inspection_done_at,
  created_at, updated_at
) VALUES (
  3, 4, 'Car not starting reliably',
  'Replace spark plugs, check battery', 'Team Beta', current_date + 1,
  true, true, true, true, true, true, false, true, true, NULL,
  NULL, NULL, NULL,
  'AWAITING_STOCK', now() - interval '2 days', now() - interval '1 day',
  now() - interval '4 days', now()
);

-- Jobs 4-8: STOCK_CONFIRMED (4-7 get invoices & status updates; Job 8 stays STOCK_CONFIRMED for invoice-generation testing)
INSERT INTO jobs (
  client_id, vehicle_id, problem_description,
  work_to_be_performed, team_name, expected_release_date,
  acc_spare_wheel, acc_jack, acc_wheel_spanner, acc_radio, acc_side_mirrors,
  acc_headrests, acc_toolkit, acc_first_aid_kit, acc_number_plates, accessories_notes,
  outside_work_description, outside_work_price, quotation,
  status, reception_done_at, inspection_done_at, stock_done_at,
  created_at, updated_at
) VALUES
(
  4, 5, 'Overheating issue',
  'Replace coolant, check radiator hoses', 'Team Alpha', current_date - 1,
  true, true, true, true, true, true, true, true, true, 'Vehicle cleaned',
  'Radiator pressure test at lab', 25.00, 'Quote approved',
  'STOCK_CONFIRMED', now() - interval '5 days', now() - interval '4 days', now() - interval '3 days',
  now() - interval '6 days', now()
),
(
  5, 6, 'Oil leak from engine',
  'Replace oil filter, oil change, check gaskets', 'Team Beta', current_date,
  true, true, true, true, true, true, true, false, true, NULL,
  NULL, NULL, NULL,
  'STOCK_CONFIRMED', now() - interval '4 days', now() - interval '3 days', now() - interval '2 days',
  now() - interval '5 days', now()
),
(
  6, 7, 'Squeaking when braking',
  'Replace brake pads all wheels', 'Team Alpha', current_date + 1,
  true, true, true, true, true, true, true, true, true, 'New vehicle',
  NULL, NULL, NULL,
  'STOCK_CONFIRMED', now() - interval '7 days', now() - interval '6 days', now() - interval '5 days',
  now() - interval '8 days', now()
),
(
  1, 2, 'Battery replacement needed',
  'Replace battery, test alternator', 'Team Beta', current_date - 2,
  true, true, true, true, true, true, true, true, true, NULL,
  'Alternator rebuild at specialist', 80.00, 'Final quote sent',
  'STOCK_CONFIRMED', now() - interval '10 days', now() - interval '9 days', now() - interval '8 days',
  now() - interval '11 days', now()
),
-- Job 8: STOCK_CONFIRMED - ready for accountant to generate invoice (tests invoice flow)
(
  5, 6, 'Timing belt replacement',
  'Replace timing belt kit, full service', 'Team Alpha', current_date + 3,
  true, true, true, true, true, true, true, true, true, NULL,
  NULL, NULL, NULL,
  'STOCK_CONFIRMED', now() - interval '2 days', now() - interval '1 day', now(),
  now() - interval '3 days', now()
);

-- =============================================================================
-- 6. JOB_COSTS (for jobs 4-8 - required before invoicing)
-- =============================================================================
INSERT INTO job_costs (job_id, labour_hours, labour_hourly_rate, outside_costs, various_costs, labour_cost, external_cost) VALUES
  (4, 2.5, 25.00, 25.00, 0, 62.50, 25.00),   -- labour 62.50 + external 25
  (5, 3.0, 25.00, 0, 5.00, 75.00, 0),         -- labour 75 + various 5
  (6, 4.0, 25.00, 0, 0, 100.00, 0),           -- labour 100
  (7, 1.5, 25.00, 80.00, 10.00, 37.50, 80.00), -- labour 37.50 + external 80 + various 10
  (8, 5.0, 25.00, 0, 15.00, 125.00, 0);       -- Job 8: timing belt + service

-- =============================================================================
-- 7. JOB_STOCK (must be before job status -> INVOICED; trigger blocks insert after)
-- Job 4: 2x Coolant, 1x Radiator Hose (stock) + 1x Outside
-- Job 5: 1x Oil Filter, 1x Engine Oil (stock)
-- Job 6: 2x Brake Pads (stock)
-- Job 7: 1x Battery (stock) + 1x Outside
-- =============================================================================
INSERT INTO job_stock (job_id, stock_item_id, item_name, quantity, unit_price, source) VALUES
  -- Job 4: stock items (trigger auto-fetches price/name from stock_items)
  (4, 6, 'Coolant 4L', 2, 20.00, 'STOCK'),
  (4, 10, 'Radiator Hose', 1, 18.00, 'STOCK'),
  -- Job 4: outside item
  (4, NULL, 'Radiator pressure test', 1, 25.00, 'OUTSIDE'),
  -- Job 5
  (5, 1, 'Oil Filter', 1, 25.00, 'STOCK'),
  (5, 5, 'Engine Oil 5L', 1, 40.00, 'STOCK'),
  -- Job 6
  (6, 2, 'Brake Pads Set', 2, 45.00, 'STOCK'),
  -- Job 7
  (7, 8, 'Battery 12V 60Ah', 1, 120.00, 'STOCK'),
  (7, NULL, 'Alternator rebuild', 1, 80.00, 'OUTSIDE'),
  -- Job 8: timing belt kit + air filter
  (8, 9, 'Timing Belt Kit', 1, 85.00, 'STOCK'),
  (8, 4, 'Air Filter', 1, 30.00, 'STOCK');

-- =============================================================================
-- 8. STOCK MOVEMENTS - OUT (issued to jobs; must have sufficient IN balance)
-- =============================================================================
INSERT INTO stock_movements (stock_item_id, job_id, movement_type, quantity, note) VALUES
  (6, 4, 'OUT', 2, 'Job 4 - coolant'),
  (10, 4, 'OUT', 1, 'Job 4 - radiator hose'),
  (1, 5, 'OUT', 1, 'Job 5 - oil filter'),
  (5, 5, 'OUT', 1, 'Job 5 - engine oil'),
  (2, 6, 'OUT', 2, 'Job 6 - brake pads'),
  (8, 7, 'OUT', 1, 'Job 7 - battery'),
  (9, 8, 'OUT', 1, 'Job 8 - timing belt'),
  (4, 8, 'OUT', 1, 'Job 8 - air filter');

-- =============================================================================
-- 9. INVOICES (for jobs 4-7)
-- Subtotal = job_stock line totals + labour + outside + various from job_costs
-- VAT 18%, grand_total = subtotal + vat_amount
-- =============================================================================
-- Job 4: 2*20 + 1*18 + 25 (outside) + 62.50 + 25 = 40+18+25+62.50+25 = 170.50
-- Job 5: 25 + 40 + 75 + 5 = 145
-- Job 6: 2*45 + 100 = 90+100 = 190
-- Job 7: 120 + 80 + 37.50 + 80 + 10 = 327.50
INSERT INTO invoices (invoice_number, job_id, invoice_date, subtotal, vat_rate, vat_amount, grand_total, amount_paid, balance_due, payment_status, invoice_type, confirmed_at) VALUES
  ('INV-2025-01-0001', 4, current_date - 1, 170.50, 18.00, 30.69, 201.19, 0, 201.19, 'UNPAID', 'REAL', now() - interval '1 day'),
  ('INV-2025-01-0002', 5, current_date, 145.00, 18.00, 26.10, 171.10, 0, 171.10, 'UNPAID', 'REAL', now()),
  ('INV-2025-01-0003', 6, current_date, 190.00, 18.00, 34.20, 224.20, 100.00, 124.20, 'PARTIALLY_PAID', 'REAL', now()),
  ('INV-2025-01-0004', 7, current_date - 2, 327.50, 18.00, 58.95, 386.45, 386.45, 0, 'PAID', 'REAL', now() - interval '2 days');

-- =============================================================================
-- 10. UPDATE JOBS 4-7 to final statuses (INVOICED, PARTIALLY_PAID, PAID)
-- =============================================================================
UPDATE jobs SET status = 'INVOICED'   WHERE id = 4;
UPDATE jobs SET status = 'INVOICED'   WHERE id = 5;
UPDATE jobs SET status = 'PARTIALLY_PAID' WHERE id = 6;
UPDATE jobs SET status = 'PAID'       WHERE id = 7;

COMMIT;

-- =============================================================================
-- SEED SUMMARY
-- =============================================================================
-- Clients:     6 (generic placeholders)
-- Vehicles:    7
-- Stock items: 10
-- Jobs:        8 (OPEN=1, INSPECTED=1, AWAITING_STOCK=1, STOCK_CONFIRMED=1, INVOICED=2, PARTIALLY_PAID=1, PAID=1)
-- Job costs:   5 (jobs 4-8)
-- Job stock:   11 lines (mix STOCK + OUTSIDE)
-- Invoices:    4 (UNPAID=2, PARTIALLY_PAID=1, PAID=1)
--
-- Create users: node scripts/create-test-user.js receptionist password123 RECEPTIONIST
--               node scripts/create-test-user.js manager password123 MANAGER
--               node scripts/create-test-user.js storekeeper password123 STOREKEEPER
--               node scripts/create-test-user.js accountant password123 ACCOUNTANT
--
-- Job 8 (STOCK_CONFIRMED): Use for testing Accountant "Generate Invoice" flow.
-- =============================================================================
