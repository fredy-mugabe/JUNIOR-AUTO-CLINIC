# Phase 2 — Authentication & Role Shell

## Purpose
Implement session-based authentication and role-aware shells to gate all subsequent features.

## Inputs
- Phase 1 outputs (env, structure).
- PRD role list and session-based auth requirement.
- `users` table in Supabase schema (username, password_hash, role).

## Outputs
- Auth endpoints with session issuance and destruction.
- Role middleware/guards for API routes.
- Client-side auth state, protected routing, and role-based navigation scaffolds.

## Files to Create
- API: auth router (login, logout, session introspection), session middleware, role guard helper.
- Client: login page, protected layout wrapper, role-aware nav stubs for each role dashboard.
- Shared: role constants/types, session storage config.

## DB Tables Used
- `users`

## API Endpoints
- `POST /auth/login` — username/password; establishes session with role.
  - Validation: username/password required; lockout policy TBD (Requires clarification).
- `POST /auth/logout` — destroys session.
- `GET /auth/session` — returns current user + role for client bootstrapping.

## UI Pages
- Login page (username/password).
- Role-aware shell placeholders: Receptionist, Manager, Store Keeper, Accountant dashboards with “no data yet” stubs.

## Validation Rules
- Trim inputs; reject empty credentials.
- Session cookie must be httpOnly, secure where possible, with idle timeout (value to be defined; Requires clarification).
- Deny access to protected routes without valid session.

## Role Permissions
- Receptionist/Manager/StoreKeeper/Accountant constants enforced in middleware and client routing.
- No feature actions yet; only access control scaffolding.

## Common Mistakes
- Using tokens instead of sessions (PRD requires session-based auth).
- Exposing password hashes to client.
- Forgetting to scope nav/views by role.
- Allowing anonymous access to feature routes.

## COMPLETION CHECKLIST (yes/no)
- Login/logout/session endpoints working with Supabase `users` table? ( )
- Session cookie httpOnly/secure flags set? ( )
- Client routes blocked when not authenticated? ( )
- Role-based shells render correct nav per role? ( )
