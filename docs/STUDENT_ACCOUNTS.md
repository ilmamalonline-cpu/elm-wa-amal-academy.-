# Student accounts (design and status)

Status legend: IMPLEMENTED = in this branch and tested. PROPOSED = written, not applied. PLANNED = not started.

## Rule (confirmed by the owner on 2026-11-28, wording to be re-confirmed)
- Child under 13: a linked guardian is mandatory. Only the guardian (or an admin) can provision, activate, reset or suspend the login.
- 13 and over: own login allowed; a guardian link is optional. A student cannot provision their own account.
- Only a birth year is stored, so a child is treated as under 13 until the year after they could have turned 13. This errs toward requiring a guardian.

## What this branch contains
- IMPLEMENTED: `lib/academy/student-auth.ts` (username normalizing and validation, age rule, generic login error, status check) with tests in `tests/student-auth.test.mjs`.
- PROPOSED: `supabase/migrations/20261128_student_accounts_private.sql` (private username registry, hashed invitations, audit log; no client access). NOT applied to any database. NOT tested against a database.
- IMPLEMENTED (code + unit tests with fake dependencies only; never run against a real Supabase): `POST /api/student-login` (username resolved server-side, Supabase Auth checks the password, one generic error for every failure, dummy sign-in for unknown/inactive users) and `POST /api/student-activate` (hashed single-use token, password set via Supabase Auth, then account marked active; retry-safe). In-memory rate limiter in `lib/academy/rate-limit.ts` (per server instance, NOT a global limit; use a shared store before launch).
- PROPOSED: three service_role-only SQL functions in the same migration (resolve username, peek and complete invitation).
- IMPLEMENTED (code only, never opened against a real Supabase): screens at `/student-login` and `/student-activate`, linked from `/login`. The login screen takes username + password, shows one message for every credential failure and a wait message when rate limited. The activation screen reads the invitation token from the URL fragment (never the query string or the server), clears it from the address bar, asks for the password twice, and checks length before posting. A signed-in student is routed to a small `/dashboard/student` home; portal routing recognises the reserved `.invalid` student address in `lib/auth/getPortal.ts`.
- PLANNED: invitation creation by guardian/admin, provisioning of the Auth user (internal `.invalid` email) with compensation on failure, recovery flow, JWT revocation on suspend, guardian_students many-to-many; teacher_assignments tests; RLS tests through real JWTs.

## Open decisions
- The existing README says children never sign in independently. This change adds an opt-in path and leaves existing guardian-only behavior unchanged.
- The endpoint needs a server-only Supabase key in Vercel. Never expose it to the browser.
- RLS/JWT tests need a separate Supabase test project (not yet provided).

## New secret
The endpoints need `SUPABASE_SERVICE_ROLE_KEY` (server-only) in Vercel. This is the first service-role use in the repo, which previously avoided it on purpose. Provision only for a test project first. Without it the endpoints fail closed with the generic error.

## Student screens (2026-11-30)
- `/student-login`: username and password, posts to `/api/student-login`, then goes to `/dashboard`, which routes a student to `/dashboard/student`. Linked from `/login` ("Student? Sign in with your username"). Signed-in visitors are redirected away from it by `proxy.ts`.
- `/student-activate`: invitation link shape is `/student-activate#token=...`, matching the teacher invitation screen. The fragment is read in the browser and removed from the address bar; the server never sees the token. A code can also be pasted by hand. Password rules are checked in the browser first (10 to 128 characters, typed twice) and again by the API.
- `/dashboard/student`: a short home that confirms the account is active and says that materials and Zoom details stay off the platform. It holds no booking, availability or Zoom code.
- Copy is Arabic and English through the existing locale cookie.

### Not verified
- Never rendered against a real Supabase project. No test project was provided, so every test here uses fakes and no database call was made.
- The service-role key is still missing in every environment, so both API routes fail closed in a real deployment.
- Nothing checks whether the student has an active enrollment; the screens only know the account status from the private table.
- The rate limiter is in memory per server instance, so it is not a global limit.
