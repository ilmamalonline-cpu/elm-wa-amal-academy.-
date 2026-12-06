# Architecture reconciliation (Phase 1)

Compares the MASTER TASK specification with what the repository actually
contains. Evidence is source code and Git history. Nothing here is live
database evidence: no Supabase credential was available, so every claim about
the live project is marked BLOCKED.

Status words: CONFIRMED (seen in the repo), INFERRED (reasonable but unproven),
UNKNOWN (not determinable from the repo), BLOCKED (needs access we do not have).

## Repository and deployment

| Item | State | Evidence |
| --- | --- | --- |
| Platform repo | CONFIRMED `ilmamalonline-cpu/elm-wa-amal-academy.-` | Next.js/TypeScript, Supabase Auth, created 2026-07-03 |
| Default branch | CONFIRMED `main` at `4bdb3ce` (2026-10-18) | production deployment from that commit, 2026-10-19 |
| Preview branches | CONFIRMED `preview/guardian-platform-repair-2026-11-16` (`b320908`), `preview/academy-implementation-20261128` (`7c4fa6e`) | Git refs |
| Second actor | CONFIRMED a package-lock commit (`b320908`) on the repair branch at 2026-12-06 05:19 UTC, not ours | commit history |
| `vercel.json`, `supabase/config.toml`, Edge Functions, GitHub Actions | CONFIRMED absent | tree at both branch heads |
| Storage buckets and policies | CONFIRMED absent from repo SQL | no `storage.` statements anywhere |
| Target Supabase project | CONFIRMED by the owner 2026-12-06: preview `dyyvpcntbbwbuzskiidb`, running | production `vbulxdnfknoybdkuhayz` is paused and stays untouched |

The specification names `elm-wa-amal-academy-site`. That repository holds a
static `index.html` on `main` and a browser-only synthetic demo on
`preview/academy-synthetic`; it is not the platform. The owner confirmed the
platform repo is the one above, so the specification is applied to it.

## Roles

| Specification | Actual |
| --- | --- |
| Admin | CONFIRMED `academy_admins`, resolved in `lib/auth/getPortal.ts`; owner bootstrap for the hardcoded owner email |
| Teacher | CONFIRMED `academy_teachers` with status, one-time invitations, `academy_teacher_assignments` |
| Guardian | CONFIRMED `academy_guardians` (one row per auth user) |
| Student | Main: no role and no login. Implementation branch: username login, activation, invitation, recovery and suspension as code and unit tests |

`PortalRole` on the implementation branch is `admin | teacher | guardian |
student`; a student is recognised by the reserved `.invalid` address, because
the student registry lives in a private schema the client cannot read.

## Schema

Actual tables referenced by repo SQL and code: `academy_guardians`,
`academy_children` (both without CREATE TABLE in the repo), `academy_admins`,
`academy_teachers`, `academy_teacher_assignments`, `academy_teacher_invites`,
`academy_individual_lessons`, `academy_learning_plans`,
`academy_practice_entries`, `academy_platform_settings`.

Specification names (`profiles`, `students`, `guardians`, `guardian_students`,
`teachers`, `teacher_assignments`, `learning_sessions`, `evaluations`,
`homework`, `attendance`, `subscriptions`, `payments`, `audit_logs`) do not
exist under those names. The nearest equivalents are the `academy_*` tables.
The specification says to reuse compatible structures rather than duplicate
them, so `academy_*` stays.

Gaps:
- CONFIRMED a child has a single `guardian_id`; there is no many-to-many
  `guardian_students`. The specification allows one child to be linked to more
  than one guardian later, so this is a schema change, not a rename.
- CONFIRMED no attendance, homework, evaluation, subscription, payment or
  audit table. `academy_individual_lessons.outcome` and `follow_up_note` are
  the only evaluation data.
- CONFIRMED the repo cannot rebuild a fresh database: `academy_guardians` and
  `academy_children` have policies and triggers in the migrations but no CREATE
  TABLE anywhere in the repo.
- BLOCKED the live schema, its migration history and its actual policies.

## Authentication

- CONFIRMED email + password through Supabase Auth, `@supabase/ssr` cookie
  sessions, `proxy.ts` middleware refreshing the session and gating
  `/dashboard`.
- CONFIRMED teacher invitations: SHA-256 token hash stored, token carried in the
  URL fragment, single use, seven days.
- CONFIRMED student username login on the implementation branch: server-side
  resolution through a service-role RPC, password checked only by Supabase Auth,
  one generic error for every failure, dummy sign-in for unknown or inactive
  accounts, per-client and per-username rate limiting, internal `.invalid`
  address, private schema with no client grants.
- CONFIRMED password recovery and suspension on the implementation branch:
  guardian or admin issues a one-hour single-use reset link; suspension writes
  the private status and bans the Auth user, so refresh tokens stop working
  while an already issued access token lives until it expires.
- UNKNOWN the project's JWT lifetime, email-confirmation setting and provider
  configuration, which set that exposure window.

## Row level security

- CONFIRMED 20 policy statements in repo SQL: 16 for the current tables, 4 in
  the archived file that targets the old booking schema.
- CONFIRMED RLS enabled on the eight tables the release migration creates; all
  eight `SECURITY DEFINER` functions in that migration set
  `search_path = pg_catalog`.
- CONFIRMED teacher policies read assignments (`academy_lessons_teacher_read_assigned`)
  and allow outcome updates only (`academy_lessons_teacher_update_outcomes`).
- CONFIRMED guardian policies are scoped to `guardian_id = auth.uid()`.
- UNKNOWN whether the live policies match the repo, whether any policy is
  broader than intended, and whether `academy_children` / `academy_guardians`
  carry the policies the code assumes. BLOCKED without a JWT-level test run.

## Specification items with no implementation

- AI intelligence layer: nothing in code.
- Educational lifecycle beyond goals, practice minutes and session outcomes:
  no assessment, ILP document, homework, attendance or evaluation records.
- Subscriptions and payments: the interface says payments are simulated; no
  table, no code.
- Audit trail: only the private `account_audit_log` proposed for student
  accounts; nothing for admin actions elsewhere.

## Priority order proposed for Phase 2

1. Live baseline: apply the proposed private migration to a test project and
   record the real schema, policies and function list.
2. Make the student path provable end to end: invitation, activation, login,
   recovery, suspension, with RLS checks under real JWTs.
3. Close the guardian/child integrity gap: `guardian_students` many-to-many and
   the policies that go with it.
4. Teacher scoping proof: tests that an unassigned teacher cannot read a
   student's records.
5. Audit logging for admin and guardian actions on student accounts.
6. Educational workflows, then the AI layer, only after the account foundation
   is verified.

## Known risks

- A second actor pushes to the repair branch; our branch must not be rebased
  onto it without a decision.
- The student features depend on a service-role key that exists nowhere yet, so
  every student endpoint fails closed in a real deployment.
- The private schema is unapplied; the SQL has never been executed.
- The in-memory rate limiter is per server instance, not a global limit.
