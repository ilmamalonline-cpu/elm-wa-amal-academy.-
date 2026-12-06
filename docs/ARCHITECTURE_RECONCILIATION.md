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
| Target Supabase project | CONTRADICTED 2026-12-06: the owner named preview `dyyvpcntbbwbuzskiidb` and production `vbulxdnfknoybdkuhayz`, but neither ref is in the account the management token belongs to (both return 403) | the account holds three other projects; only `qcdolzoozfsxkfcqdqir`, named `elm-wa-amal-academy-prod`, is running. See Live baseline |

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
- LIVE, on `qcdolzoozfsxkfcqdqir` only: the seven `academy_*` tables exist,
  RLS is on for all seven, 20 policies exist, five migrations ran on
  2026-11-04, and every table is empty. `academy_guardians` and
  `academy_children` exist only there, which confirms the repo cannot rebuild
  a fresh database.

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
- LIVE on `qcdolzoozfsxkfcqdqir`: JWT lifetime 3600 seconds, email confirmation
  required (`mailer_autoconfirm` off), email signup enabled, `site_url` still
  `http://localhost:3000`, `uri_allow_list` empty, no custom SMTP. The
  suspension window is therefore up to one hour, and recovery links would point
  at localhost until `site_url` is set.

## Row level security

- CONFIRMED 20 policy statements in repo SQL: 16 for the current tables, 4 in
  the archived file that targets the old booking schema.
- CONFIRMED RLS enabled on the eight tables the release migration creates; all
  eight `SECURITY DEFINER` functions in that migration set
  `search_path = pg_catalog`.
- CONFIRMED teacher policies read assignments (`academy_lessons_teacher_read_assigned`)
  and allow outcome updates only (`academy_lessons_teacher_update_outcomes`).
- CONFIRMED guardian policies are scoped to `guardian_id = auth.uid()`.
- LIVE on `qcdolzoozfsxkfcqdqir`: 20 policies, all for role `authenticated`.
  Sixteen match the repo set (own-row select/insert/update/delete on
  `academy_guardians`, `academy_children`, `academy_learning_plans`,
  `academy_practice_entries`, plus read-self on `academy_teachers` and
  `academy_teacher_assignments`). Four are live-only: teacher read of assigned
  lessons and teacher outcome updates. `academy_children` and
  `academy_guardians` do carry the policies the code assumes.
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

Measured through the Supabase management API with a read-only token. No writes
were made to any project.

| Project ref | Name | Region | Created | Status |
| --- | --- | --- | --- | --- |
| `qcdolzoozfsxkfcqdqir` | `elm-wa-amal-academy-prod` | eu-central-1 | 2026-11-04 | ACTIVE_HEALTHY |
| `tqbsjlqwhghdxjvhedws` | `elm-wa-amal-academy-db` | eu-west-1 | 2026-07-03 | INACTIVE |
| `fotjpqvwxcygakvnirtz` | `ilmamalonline-cpu's Project` | eu-west-2 | 2026-06-29 | INACTIVE |

The project names are not evidence of their role: the only running project is
the one named `-prod`, and it holds no data. Every table is empty, including
`auth.users`:

`academy_guardians` 0, `academy_children` 0, `academy_teachers` 0,
`academy_teacher_assignments` 0, `academy_individual_lessons` 0,
`academy_learning_plans` 0, `academy_practice_entries` 0, `auth.users` 0.

### What the live database actually contains

- Tables: the seven `academy_*` tables only. `academy_admins`,
  `academy_platform_settings` and `academy_teacher_invites` do not exist in any
  schema, so admin resolution, the owner bootstrap, the signup gate and teacher
  invitations have nothing to read or write live.
- Columns match the code for `academy_children` (`id`, `guardian_id`,
  `display_name`, `birth_year`, `created_at`), `academy_guardians` (`id`,
  `display_name`, `locale`, `consent_version`, `consented_at`) and
  `academy_teachers` (`id`, `display_name`, `time_zone`, `status`,
  `created_at`).
- RLS is enabled on all seven tables; 20 policies exist, all for role
  `authenticated`; none mentions an admin or a settings table.
- Triggers are attached as the repo writes them: `academy_children_birth_year_guard`,
  `academy_guardians_id_guard`, `academy_lessons_assignment`,
  `academy_lessons_time_zone`, `academy_learning_plans_updated_at`,
  `academy_practice_entries_date_guard`, `academy_teachers_time_zone`.
- Functions: only `academy_guardian_session_summaries` is `SECURITY DEFINER`.
  None of the invitation, invite-acceptance or student RPCs exist.
- There is no trigger on `auth.users` and no registration-gate function, so the
  `owner_only` signup rule is not enforced by the database today, and signup is
  enabled in the auth settings.
- No `private` schema, no `student_logins` / `student_password_resets` /
  `account_audit_log` table, no storage buckets, no custom SMTP.
- Migration history holds five entries, all `2026-11-04`
  (`20261104061203` to `20261104061307`). Nothing from `20261116`, `20261120`,
  `20261121` or `20261128` is recorded, yet tables and triggers written in
  `20261116` do exist. So that file was applied outside the tracked migration
  path and only in part: three of its tables are missing. The cause is unknown
  and cannot be settled from the outside.

The consequence for this branch: `20261128_student_accounts_private.sql` has
never run anywhere, and the username, activation, recovery, suspension and
audit tables it creates exist in no project. The same is true of the three
`2026112x` hardening migrations. Until they are applied to a real test project,
every student endpoint fails closed by design.

Two further consequences: there is no separate running preview project to test
against, and the refs the owner named belong to a different account or
organization than this token. Which ref is the authorized test target is an
open question for the owner; until it is answered, nothing is written.

## Priority order proposed for Phase 2

1. Live baseline: settle which project ref is the authorized test target, then
   apply the proposed private migration there and record the real schema,
   policies and function list. The read-only half is done and recorded above.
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
