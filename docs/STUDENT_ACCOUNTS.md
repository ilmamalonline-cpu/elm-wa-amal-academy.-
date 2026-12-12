# Student accounts (design and status)

Status legend: IMPLEMENTED = in this branch and tested. PROPOSED = written, not applied. PLANNED = not started.

## Rule (stated by the owner on 2026-11-28 and re-confirmed on 2026-11-30 in the assistant conversation)
- Child under 13: a linked guardian is mandatory. Only the guardian (or an admin) can provision, activate, reset or suspend the login.
- 13 and over: own login allowed; a guardian link is optional. A student cannot provision their own account.
- Only a birth year is stored, so a child is treated as under 13 until the year after they could have turned 13. This errs toward requiring a guardian.

## What this branch contains
- IMPLEMENTED: `lib/academy/student-auth.ts` (username normalizing and validation, age rule, generic login error, status check) with tests in `tests/student-auth.test.mjs`.
- APPLIED on the preview project `dyyvpcntbbwbuzskiidb` on 2026-12-06 (migration version `20261206083140`): `supabase/migrations/20261128_student_accounts_private.sql` (private username registry, hashed invitations, password resets, audit log; no client access). Not applied to production. Verified from the live database: private schema present, four tables with RLS enabled and forced, no schema or table privilege for `anon` or `authenticated`, ten functions `SECURITY DEFINER` with `search_path = pg_catalog` executable by `service_role` only.
- IMPLEMENTED (code + unit tests with fake dependencies only; never run against a real Supabase): `POST /api/student-login` (username resolved server-side, Supabase Auth checks the password, one generic error for every failure, dummy sign-in for unknown/inactive users) and `POST /api/student-activate` (hashed single-use token, password set via Supabase Auth, then account marked active; retry-safe). In-memory rate limiter in `lib/academy/rate-limit.ts` (per server instance, NOT a global limit; use a shared store before launch).
- APPLIED, service_role only: eleven SQL functions, including `academy_reserve_student_address` used by the invite route to pass the owner-only registration gate in the same migration (resolve username, invitation peek and complete, login creation and reissue, reset creation, peek and complete, status change, per-child lookup).
- IMPLEMENTED (code only, never opened against a real Supabase): screens at `/student-login` and `/student-activate`, linked from `/login`. The login screen takes username + password, shows one message for every credential failure and a wait message when rate limited. The activation screen reads the invitation token from the URL fragment (never the query string or the server), clears it from the address bar, asks for the password twice, and checks length before posting. A signed-in student is routed to a small `/dashboard/student` home; portal routing recognises the reserved `.invalid` student address in `lib/auth/getPortal.ts`.
- IMPLEMENTED (code + unit tests with fakes; never run against a real Supabase): invitation creation. `POST /api/student-invite` checks the caller is the child's guardian or an academy admin, applies the age rule, creates the Auth user with the internal `.invalid` address (no password), then writes the private credential and the hashed invitation in one statement; if that statement fails the Auth user is deleted. `GET` returns the current login state and a suggested username. A pending login gets a fresh link and the older unused link stops working. `POST /api/student-invite` also refuses active, suspended and revoked logins. The guardian portal shows this as a card per child, with a copyable link that expires in 7 days. Proposed SQL functions `academy_student_login_for_child`, `academy_create_student_login` and `academy_create_student_invitation` are in the same unapplied migration, service_role only.
- IMPLEMENTED (code + unit tests with fakes; never run against a real Supabase): password recovery and suspension. A guardian or admin issues a one-hour single-use reset link (`POST /api/student-recovery`), the student sets the password at `/student-reset` (`POST /api/student-reset`), and only the hash is stored. Suspension (`POST /api/student-status`) writes the private status and bans the Auth user, so new sign-ins and refresh tokens stop at once while an access token already issued lives until it expires. Reactivation lifts the ban. The guardian portal card and a new admin section both drive these.
- PLANNED: guardian_students many-to-many; teacher_assignments tests; RLS tests through real JWTs.

## Open decisions
- The existing README says children never sign in independently. This change adds an opt-in path and leaves the guardian portal unchanged. The owner answered on 2026-11-30, in the assistant conversation, that 13+ students may use a login without a guardian; the README opening was updated on the same day to match.
- The endpoint needs a server-only Supabase key in Vercel. Never expose it to the browser.
- RLS/JWT tests need a separate Supabase test project (not yet provided).

## New secret
The endpoints need `SUPABASE_SERVICE_ROLE_KEY` (server-only) in Vercel. This is the first service-role use in the repo, which previously avoided it on purpose. Provision only for a test project first. Without it the endpoints fail closed with the generic error.

## Student screens (2026-11-30)
- `/student-login`: username and password, posts to `/api/student-login`, then goes to `/dashboard`, which routes a student to `/dashboard/student`. Linked from `/login` ("Student? Sign in with your username"). Signed-in visitors are redirected away from it by `proxy.ts`.
- `/student-activate`: invitation link shape is `/student-activate#token=...`, matching the teacher invitation screen. The fragment is read in the browser and removed from the address bar; the server never sees the token. A code can also be pasted by hand. Password rules are checked in the browser first (10 to 128 characters, typed twice) and again by the API.
- `/dashboard/student`: a short home that confirms the account is active and says that materials and Zoom details stay off the platform. It holds no booking, availability or Zoom code.
- Copy is Arabic and English through the existing locale cookie.

### Invitation creation (2026-11-30)
- The guardian picks the child, sees the login state, edits the username and creates the link. The link is shown once, copied by the guardian and sent to the student outside the platform.
- Admin accounts can call the same endpoint; there is no admin screen for it yet.
- The under-13 rule is enforced in `decideStudentInvite`: under 13 needs a linked guardian; 13 and over does not, but the student still cannot create their own login. A child whose 13th birthday may still be ahead counts as under 13.
- Nothing creates a login for a child whose profile has no guardian, because `academy_children.guardian_id` is the only guardian link in the schema.

### Recovery and suspension (2026-12-06)
- Recovery is offered only for an active login. Pending accounts are activated, suspended ones reactivated, revoked ones replaced.
- Under 13: the guardian controls activation, recovery and suspension; 13 and over: guardian or admin, and the student still cannot change their own status.
- The SQL for this adds `private.student_password_resets` and four service_role functions (`academy_create_student_reset`, `academy_peek_student_reset`, `academy_complete_student_reset`, `academy_set_student_status`). It was applied on 2026-12-06 with the rest of the private-schema migration; the live project carries all four (re-checked on 2026-12-08 by listing `pg_proc`), so the earlier "unapplied" note in this file was stale.
- The suspension window is the project's JWT lifetime, not zero: the ban stops refreshes, but an access token already issued stays valid until it expires. Closing that gap needs a status check inside RLS, which is database work and is not written yet.

### Not verified
- End to end on the preview project, 2026-12-06: invitation, activation, username sign-in, student portal, admin-portal refusal, cross-child refusal, recovery, suspension and reactivation all passed against the live database. See `docs/PREVIEW_E2E_TEST_2026-12-06.md`. The unit tests use fakes; no database call is made in them. The SQL functions now exist on the preview project, but none of them has been exercised through the HTTP routes yet, because the deployment still lacks `SUPABASE_SERVICE_ROLE_KEY`. A read-only call to `academy_resolve_student_login` on the live database returned zero rows without error, which proves the function and its `search_path` are valid; it does not prove the whole flow.
- The service-role key is still missing in every environment, so both API routes fail closed in a real deployment.
- Nothing checks whether the student has an active enrollment; the screens only know the account status from the private table.
- The rate limiter is in memory per server instance, so it is not a global limit.
