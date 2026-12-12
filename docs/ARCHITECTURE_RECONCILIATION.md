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
| Target Supabase project | CONFIRMED 2026-12-06: preview `dyyvpcntbbwbuzskiidb` (`elm-wa-amal-academy-preview`) is running on the GitHub-signed-in account `@ilmamalonline-cpu` | production `vbulxdnfknoybdkuhayz` is paused in the same organization and stays untouched. A second Supabase account holds an empty `elm-wa-amal-academy-prod` project that the deployment does not use. See Live baseline |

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
- LIVE on the preview project: all ten `academy_*` tables exist, including
  `academy_admins`, `academy_platform_settings` and `academy_teacher_invites`.
  `academy_guardians` and `academy_children` have no CREATE TABLE in the repo,
  so they can only be rebuilt from the live schema, not from the migrations.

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
- LIVE on the preview project: JWT lifetime 3600 seconds, email confirmation
  required (`mailer_autoconfirm` off), email signup enabled, `site_url` still
  `http://localhost:3000`, an allow-list naming two routes the repo does not
  serve, no custom SMTP. The suspension window is therefore up to one hour, and
  Supabase-generated links would point at localhost until `site_url` is set.

## Row level security

- CONFIRMED 20 policy statements in repo SQL: 16 for the current tables, 4 in
  the archived file that targets the old booking schema.
- CONFIRMED RLS enabled on the eight tables the release migration creates; all
  eight `SECURITY DEFINER` functions in that migration set
  `search_path = pg_catalog`.
- CONFIRMED teacher policies read assignments (`academy_lessons_teacher_read_assigned`)
  and allow outcome updates only (`academy_lessons_teacher_update_outcomes`).
- CONFIRMED guardian policies are scoped to `guardian_id = auth.uid()`.
- LIVE on the preview project: 30 policies, all for role `authenticated`, and
  RLS on for all ten tables. `academy_children` and `academy_guardians` carry
  the own-row policies the code assumes, and neither has a delete policy.
- LIVE the owner-only signup rule is enforced by
  `academy_enforce_registration_mode` on `auth.users`, with
  `academy_platform_settings.signup_mode = owner_only`.
- UNKNOWN whether those policies behave as written under real JWTs. Reading
  `pg_policies` shows the definition, not the effect; a JWT-level test run is
  still owed.

## Specification items with no implementation

- AI intelligence layer: nothing in code.
- Educational lifecycle beyond goals, practice minutes and session outcomes:
  no assessment, ILP document, homework, attendance or evaluation records.
- Subscriptions and payments: the interface says payments are simulated; no
  table, no code.
- Audit trail: only the private `account_audit_log` proposed for student
  accounts; nothing for admin actions elsewhere.

## Live baseline (Phase 0, read-only, 2026-12-06)

Measured through the Supabase management API. No writes were made to any
project. Two Supabase accounts are involved and they hold different projects,
which is why the first token could not see the project the deployment uses.

Account A, the owner's own account, organization `kvmipjiimjheinazmgua`: three
projects, none of them the target. `qcdolzoozfsxkfcqdqir`
(`elm-wa-amal-academy-prod`) is the only one running, and it is empty: seven
`academy_*` tables, no admin, settings or invite tables, no registration gate,
no data. It is not used by the deployment.

Account B, the GitHub-signed-in account `@ilmamalonline-cpu`, organization
`Ilm_amal_academy website` (`ktelrjrbbnsfqyqywnyy`): two projects.

| Project ref | Name | Region | Created | Status |
| --- | --- | --- | --- | --- |
| `dyyvpcntbbwbuzskiidb` | `elm-wa-amal-academy-preview` | eu-central-1 | 2026-10-21 | ACTIVE_HEALTHY |
| `vbulxdnfknoybdkuhayz` | `ilmamalonline-cpu's Project` | - | - | INACTIVE |

The preview project is the target. Production is the paused project in the same
organization and is never touched.

### Preview project contents

Postgres 17.11, 12 MB, ten tables in `public`, RLS enabled on all ten:
`academy_admins`, `academy_children`, `academy_guardians`,
`academy_individual_lessons`, `academy_learning_plans`,
`academy_platform_settings`, `academy_practice_entries`,
`academy_teacher_assignments`, `academy_teacher_invites`, `academy_teachers`.
No `private` schema. No storage buckets and no storage policies.

Rows: `academy_admins` 1, `academy_guardians` 1, `academy_children` 2,
`academy_learning_plans` 1, `academy_practice_entries` 1,
`academy_platform_settings` 1, `academy_individual_lessons` 0,
`academy_teacher_assignments` 0, `academy_teacher_invites` 0,
`academy_teachers` 0, `auth.users` 1. One guardian account with two children.

Policies: 30, all for role `authenticated`.
- `academy_admins`: read self or admin; insert only when `id = auth.uid()` and
  `academy_is_owner_account()`.
- `academy_children`: guardian own select/insert/update plus admin read; no
  delete policy. `academy_guardians`: own select/insert/update only; no delete.
- `academy_individual_lessons`: admin all; teacher read of assigned lessons
  while the assignment and the teacher are active; teacher update only while
  `status = 'scheduled'` under the same test.
- `academy_learning_plans`, `academy_practice_entries`: guardian all scoped to
  `guardian_id = auth.uid()` and to a child owned by that guardian, plus
  delete-own and admin read.
- `academy_teacher_assignments`: admin all, read self when active.
- `academy_teacher_invites`: admin read, admin insert with
  `created_by = auth.uid()`. `academy_teachers`: admin all, read self when
  active.

Triggers: eight in `public` (birth-year guard, guardian id guard, lesson
assignment, lesson teacher-outcome-only, lesson time zone, learning plan
`updated_at`, practice date guard, teacher time zone) and one on `auth.users`:
`academy_enforce_registration_mode`. The owner-only signup rule is live.

Functions: twelve `academy_*` functions, all with `search_path = pg_catalog`.
`SECURITY DEFINER`: `academy_accept_teacher_invite`, `academy_is_admin`,
`academy_is_owner_account`, `academy_teacher_roster`,
`academy_teacher_outcome_only`, `academy_guardian_session_summaries`,
`academy_individual_lesson_assignment_guard`, `academy_enforce_registration_mode`.

`academy_platform_settings` holds one row: `signup_mode = owner_only`,
`owner_email = abdelrahmanbakri113@gmail.com`, updated 2026-11-16.

Migration history: eight entries, all repo migrations through 2026-11-21.
`20261128_student_accounts_private.sql` was applied to this project on
2026-12-06 as migration version `20261206083140`. It created the `private`
schema with `student_login_credentials`, `student_account_invitations`,
`student_password_resets` and `account_audit_log`, all with RLS enabled and
forced, and ten `SECURITY DEFINER` functions with `search_path = pg_catalog`
executable by `service_role` only. Verified from the live database, not from the
file. The features still cannot run in a deployment until
`SUPABASE_SERVICE_ROLE_KEY` exists there.

Auth settings: `site_url` is still `http://localhost:3000`; the redirect
allow-list holds two Vercel preview URLs pointing at `/auth/family/callback` and
`/auth/teacher/invite`, paths this repository does not have (it serves
`/auth/callback` and `/teacher-invite`); confirm email on; signup on; JWT 3600
seconds; no custom SMTP; captcha off; GitHub and Google providers off.

### What that means for testing

Registration can be exercised in the app today: the database gate is in place
and the guardian and child rows are real.

Email cannot be tested yet, and the cause is configuration, not code. Three
settings block it: `site_url` points at localhost, the allow-list names routes
that no longer exist, and there is no SMTP. Changing them is a write on the
preview project and needs the owner's go-ahead.

The live project carries four admin and teacher policies and two functions
(`academy_teacher_roster`, `academy_teacher_outcome_only`) that the repository
migrations do not contain. They exist only in the live project and should be
folded back into the repo.

## Priority order proposed for Phase 2

1. Live baseline: done and recorded above. Next is applying
   `20261128_student_accounts_private.sql` to the preview project, which needs
   the owner's go-ahead, then fixing the preview auth settings so email can be
   tested at all.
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
- `signup_mode = 'owner_only'` also blocked accounts the server creates, which
  broke student invitation. Fixed on preview by
  `20261206_student_signup_exemption.sql`: the invite route reserves the exact
  address it will create in `private.student_signup_allowlist`, and the
  registration trigger lets that one address through. Verified with the gate at
  `owner_only`. See `docs/PREVIEW_E2E_TEST_2026-12-06.md`.
- The private schema is applied on preview and empty. Its functions have not
  been exercised through the HTTP routes, because no deployment carries
  `SUPABASE_SERVICE_ROLE_KEY` yet.
- The in-memory rate limiter is per server instance, not a global limit.
