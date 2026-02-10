# Workflow (AI + Developer)

## Document Authority
1) PRD.md (single source of truth).
2) Provided DB schema (`DATABASE_SETUP_supabase.sql`) and credentials note.
3) This foundation docs set (architecture, api-spec, implementation, phases).
4) Subsequent tickets/spec addenda.
Never replace PRD; mark gaps as “Requires clarification”.

## Working Rules
- No new features beyond PRD; no removal of PRD items.
- Use Supabase/PostgreSQL stack as specified; any “MySQL” request needs explicit approval.
- Session-based auth only; respect role boundaries and status locks.
- Real-time reads; avoid client caching that hides updates.
- Printing uses built-in HTML templates (job card, invoice); no external PDF dependency.
- Negative stock, forward-only status, invoice locks, deletion rules must be enforced in API and DB.

## Change Control
- Any deviation from PRD requires written approval and a doc update.
- Capture clarifications inline in phase docs; do not code unclear areas.
- Track overrides via `accountant_edits`; keep audit/logs for sensitive actions.
- Exports must precede deletions; deletion only monthly, blocked if unpaid jobs.

## Collaboration with AI
- Developer remains final reviewer; AI proposes, developer approves.
- Ask clarifying questions early during setup; do not proceed on assumptions.
- Keep responses concise, implementation-ready, and role-scoped.
