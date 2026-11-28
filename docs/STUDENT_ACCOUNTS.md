# Student accounts (design and status)

Status legend: IMPLEMENTED = in this branch and tested. PROPOSED = written, not applied. PLANNED = not started.

## Rule (confirmed by the owner on 2026-11-28, wording to be re-confirmed)
- Child under 13: a linked guardian is mandatory. Only the guardian (or an admin) can provision, activate, reset or suspend the login.
- 13 and over: own login allowed; a guardian link is optional. A student cannot provision their own account.
- Only a birth year is stored, so a child is treated as under 13 until the year after they could have turned 13. This errs toward requiring a guardian.

## What this branch contains
- IMPLEMENTED: `lib/academy/student-auth.ts` (username normalizing and validation, age rule, generic login error, status check) with tests in `tests/student-auth.test.mjs`.
- PROPOSED: `supabase/migrations/20261128_student_accounts_private.sql` (private username registry, hashed invitations, audit log; no client access). NOT applied to any database. NOT tested against a database.
- PLANNED: server-only endpoint that resolves a username to the Auth identity and lets Supabase Auth check the password; rate limiting; activation and recovery screens; guardian_students many-to-many; teacher_assignments tests; RLS tests through real JWTs.

## Open decisions
- The existing README says children never sign in independently. This change adds an opt-in path and leaves existing guardian-only behavior unchanged.
- The endpoint needs a server-only Supabase key in Vercel. Never expose it to the browser.
- RLS/JWT tests need a separate Supabase test project (not yet provided).
