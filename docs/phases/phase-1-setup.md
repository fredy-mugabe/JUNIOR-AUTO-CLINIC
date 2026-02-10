# Phase 1 — Setup & Foundations

## Purpose
Establish project structure, environment, and connectivity to the existing Supabase/PostgreSQL database per PRD. No feature logic yet.

## Inputs
- PRD.md (authority).
- architecture.md, api-spec.md, implementation.md, workflow dev.md.
- Supabase project URL and anon key from `database gude line.md`.
- Existing schema `DATABASE_SETUP_supabase.sql` (do not alter without approval).

## Outputs
- Repo skeleton for React client and Node/Express API.
- Environment files (.env templates) referencing Supabase URL/key and session secret (exact secrets stored locally).
- Shared constants for roles, job statuses, VAT rate (18%).
- Health-check endpoint and CI/lint/test harness configured.

## Files to Create
- Top-level README section noting PRD authority and Supabase usage.
- `.env.example` for API and client (placeholders only).
- Base folder layout: `api/`, `web/`, `docs/`.
- Basic health check route spec (no business code).

## DB Tables Used
- Connectivity only; no mutations. Reference existing tables for migrations sanity check if needed.

## API Endpoints (scaffolding)
- `GET /health` (responds without DB mutation).
- No auth/feature endpoints yet.

## UI Pages
- None featureful; optionally a placeholder “System initializing” screen to verify client build.

## Validation Rules
- Ensure env values exist at boot; fail fast if Supabase URL/key or session secret missing.
- No business data validation in this phase.

## Role Permissions
- Not applicable yet; confirm roles list and constants (Receptionist, Manager, StoreKeeper, Accountant).

## Common Mistakes
- Introducing MySQL tooling (PRD mandates PostgreSQL/Supabase) — Requires clarification before any change.
- Caching data locally; must plan for real-time fetch later.
- Modifying provided schema.

## COMPLETION CHECKLIST (yes/no)
- .env templates present with Supabase URL/key placeholders? ( )
- Roles and status enums defined centrally? ( )
- Health endpoint responds? ( )
- Lint/test/format scripts run clean? ( )
