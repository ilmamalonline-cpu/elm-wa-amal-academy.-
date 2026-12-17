# Review package: Elm wa Amal Academy platform

For an independent reviewer who has not seen this project before. It says what
the platform does, how access is decided, what has been proven and how, what is
still open, and how to rebuild the database from the repository. Each section
points at the document that holds the evidence instead of repeating it.

Everything marked measured was read from the live preview project on
2026-12-08. Everything marked written is in the repository and not applied.

## 0. Where the work lives

| Item | Value |
| --- | --- |
| Platform repository | `ilmamalonline-cpu/elm-wa-amal-academy.-` |
| Branch reviewed | `preview/academy-implementation-20261128` |
| Default branch, not touched | `main` at `4bdb3ce` |
| Preview database | `dyyvpcntbbwbuzskiidb` (`elm-wa-amal-academy-preview`), eu-central-1, Postgres 17.11 |
| Production database, not touched | `vbulxdnfknoybdkuhayz`, paused |
| Other Supabase account | holds an empty `elm-wa-amal-academy-prod` that the deployment does not use |

The repository named in the original brief, `elm-wa-amal-academy-site`, is not
this platform: it holds a static page and a synthetic demo. The owner confirmed
the platform repository is the one above. Evidence:
`docs/ARCHITECTURE_RECONCILIATION.md`, section "Repository and deployment".

## 1. What the platform does today

A Next.js application on Supabase Auth and Postgres, with four kinds of account
and one Arabic-first interface that also carries English strings:

- **Guardian**: signs up with email and password, gets a guardian row, adds
  children, sets a weekly goal and logs practice minutes. A dashboard workspace
  lists each child with their login state and, where a lesson exists, their
  session summaries.
- **Student**: no email of their own. The guardian creates a login for a child,
  the child activates it with a one-time link, and afterwards signs in with a
  username and password. The student home says the account is active and
  deliberately holds no materials, booking or meeting codes.
- **Teacher**: provisioned by an administrator, accepts a one-time invitation,
  and sees only the children they are assigned to, with their scheduled lessons
  and the ability to record an outcome after a lesson ends.
- **Admin**: the owner account. Reads every family and every teacher, manages
  teachers and assignments.

Registration is gated: `public.academy_platform_settings.signup_mode` is
`owner_only` on the preview project, and a trigger on `auth.users` refuses any
address except the owner's. Server-created accounts pass through a reservation
(see section 5).

What the brief asked for and the platform does not have: an AI layer, homework,
attendance, assessment beyond lesson outcomes, subscriptions, payments, and an
audit trail for admin actions. Evidence: `docs/ARCHITECTURE_RECONCILIATION.md`,
section "Specification items with no implementation".

## 2. Roles and the access model

Access is decided in two layers. The application routes a signed-in user to one
of four portals by looking up which profile row exists (`lib/auth/getPortal.ts`);
a student is recognised by the reserved `.invalid` address because the student
registry sits in a private schema the browser cannot read. The database then
decides what that user can actually see, through row level security.

The database layer, as measured today:

| Layer | Count |
| --- | --- |
| Tables in `public` | 10, all with RLS enabled |
| Tables in `private` | 5, RLS enabled and forced, no grants to `anon` or `authenticated` |
| Policies in `public` | 30, all for role `authenticated` |
| `academy_*` functions | 24, `SECURITY DEFINER` with `search_path` pinned where they touch private tables |
| Triggers | 9: 8 on `public` tables, 1 on `auth.users` (the registration gate) |

The policies in one line each:

- guardians and children: a guardian sees and edits only rows keyed to its own
  auth id, and an admin sees all;
- learning plans and practice entries: the same own-row rule, joined through
  `academy_children`;
- lessons: a teacher reads and updates only lessons for children they hold an
  active assignment for, and an admin sees all;
- teachers and assignments: a teacher reads its own row and its own
  assignments, an admin manages all;
- teacher invitations: admin only;
- admins: a user can read its own row, and only the owner account can insert
  one.

### What has been proven, and how

The method is the same in both rounds: inside a transaction, switch to the
`authenticated` role and set `request.jwt.claims` to a chosen subject, then run
the query and roll back. That is exactly what PostgREST does for a real request,
so `auth.uid()` and every policy evaluate as they would for that user.

| Round | Date | What it establishes | Document |
| --- | --- | --- | --- |
| First | 2026-12-06 | A signed-in guardian sees its own family and nothing else; an unrelated subject sees nothing; an anonymous caller is refused. Teacher isolation proven negatively only. | `docs/RLS_PROOF_2026-12-06.md` |
| Second | 2026-12-08 | An active assigned teacher sees its own assigned lessons and records outcomes on them, and sees or writes nothing of another teacher's. An ordinary guardian that is not an admin proves the pure own-row path. | `docs/RLS_PROOF_2026-12-08_TEACHER_AND_GUARDIAN.md` |

The second round created real Auth users and real rows, ran the proof in both
directions, then deleted all of it and verified the counts returned to the
baseline. Both documents carry the exact results and the cleanup counts.

### What is not proven

- A real student session reading `public` tables. A student holds no guardian
  row and no teacher row, so under these policies it evaluates like an unrelated
  subject, which is what was tested. That is a proxy, not a student session.
- The suspension window. A ban stops refreshes, but an access token already
  issued stays valid until it expires (one hour). Closing that needs a status
  check inside RLS, which is not written.
- Anything about the deployed site. The deployment and the Vercel project are
  outside this workstream.

## 3. Student account lifecycle

The rule, stated by the owner and recorded in `docs/STUDENT_ACCOUNTS.md`: a
child under 13 needs a linked guardian, and only the guardian or an admin can
provision, activate, reset or suspend the login; at 13 and over a login is
allowed without a guardian, but the student still cannot create or change it.
Only a birth year is stored, so a child counts as under 13 until the year after
they could have turned 13.

The flow, in order:

1. The guardian opens the child's card in the dashboard and asks for a login.
   The server checks the caller is that child's guardian or an admin, applies
   the age rule, and creates an Auth user with an internal address ending
   `@students.elmwaamal.invalid`, no password and a student marker.
2. The same request writes the private credential row and a hashed invitation
   in one statement. If that statement fails, the Auth user is deleted, so no
   orphan login is left behind.
3. The guardian copies a one-time link, valid seven days, and sends it to the
   child outside the platform. The token travels in the URL fragment, so the
   server never sees it.
4. The child sets a password on the activation screen. Only the hash is stored.
5. The child signs in with a username and password. The username is resolved
   server-side, Supabase Auth checks the password, every failure returns one
   generic message, and unknown or inactive usernames get a dummy sign-in so
   the response time does not reveal whether the account exists.
6. Recovery and suspension: a guardian or admin issues a one-hour single-use
   reset link; suspension writes the private status and bans the Auth user;
   reactivation lifts the ban.

Evidence: `docs/STUDENT_ACCOUNTS.md` for the design and the file-by-file state,
`docs/PREVIEW_E2E_TEST_2026-12-06.md` for the end-to-end run on the live
project (invitation, activation, username sign-in, student portal, admin
refusal, cross-child refusal, recovery, suspension, reactivation, all passing).

Known limits of that flow: the rate limiter is in memory per server instance,
so it is not a global limit; nothing checks whether a student has an active
enrollment; and the deployment needs the service-role key in its environment,
which is a deployment matter, not a database one.

## 4. Migrations: what each one does

Thirteen rows in `supabase_migrations.schema_migrations`. Seven migration files
in the repository.

| Version in history | File | State | What it does |
| --- | --- | --- | --- |
| `20261021150827` | none | live only | Created `academy_guardians` and `academy_children` and their own-row policies. |
| `20261021190136` | none | live only | Guardian learning persistence: plans and practice entries, and their policies. |
| `20261023083713` | none | live only | Teacher and individual lesson schedule foundation. |
| `20261023090423` | none | live only | Teacher session outcomes and guardian session summaries. |
| `20261116183539` | `20261116_guardian_platform_release.sql` | applied | The additive release: creates the remaining eight tables, RLS, 16 policies, the registration gate, the guard triggers and the `SECURITY DEFINER` functions. |
| `20261120200625` | `20261120_restrict_trigger_execute.sql` | applied | Rebinds the registration guard to the reviewed owner-only function and revokes execute from clients. |
| `20261120200633` | `20261120_prevent_guardian_record_deletes.sql` | applied | Drops the delete-own policies so family records cannot be deleted from the client. |
| `20261120223124` | `20261121_prevent_followup_record_deletes.sql` | applied | Revokes `DELETE` on plans, lessons, assignments and teachers. |
| `20261206083140` | `20261128_student_accounts_private.sql` | applied | Creates the `private` schema: four tables, RLS forced, no client grants, ten `service_role`-only functions. |
| `20261206085449` | `20261206_student_signup_exemption.sql` | applied | First attempt at letting server-created accounts past the gate (metadata). Superseded. |
| `20261206085541` | same file | applied | Second attempt (empty password). Superseded. |
| `20261206085639` | same file | applied | Third attempt (confirmed address). Superseded. |
| `20261206085715` | same file | applied | The reservation design that works and is what the database runs. |
| `20261208143600` | `20261207_repo_schema_parity.sql` | applied | Rebuilds, from the repository, the two tables and fourteen policies that only existed live, plus the guardian id-immutability guard. A no-op on a database that already has them. |

### The four-row episode

The registration gate refuses every non-owner address, which also refused the
accounts the server creates for students. Three discriminators were measured
and rejected before one worked: at `BEFORE INSERT` on `auth.users` GoTrue has
not yet written `app_metadata`, has not set `email_confirmed_at`, and has
already generated a password hash even when no password was supplied. Each
attempt was applied, failed, and was replaced, which is why the history holds
four rows for one file. The history was deliberately not rewritten: the
sequence is the record of how the design was found, and the last row is the one
the database runs. Details: `docs/PREVIEW_E2E_TEST_2026-12-06.md`, section
"Defect 2".

The design that works: the server reserves the exact address it is about to
create in `private.student_signup_allowlist`, through
`academy_reserve_student_address(text)`, which only `service_role` can call.
The gate lets a reserved address through once and deletes the reservation.
Verified on the live project: a non-owner address with no reservation is
refused; a reserved one is created; the public sign-up form cannot reserve.

## 5. Known gaps and open risks

| Gap | State | Where it is tracked |
| --- | --- | --- |
| One child, one guardian | Deferred by the owner on 2026-12-08. `academy_children.guardian_id` is a single column; the many-to-many design is written but not applied. | `docs/MULTI_GUARDIAN_DESIGN.md` |
| No email | No SMTP on the project, so confirmation and recovery mail cannot be sent. Accounts created by the server are created already confirmed, which is why the student flow works without it. | `docs/EMAIL_AND_LINKS_SETUP.md` |
| The reservation admits any kind of account | A reserved address can create a guardian or a teacher account, not only a student. The insert point cannot check the kind (section 4). The reachable part, a student promoting itself to guardian through the Data API, is closed by a migration applied to the preview project on 2026-12-17 and verified in rolled-back transactions (negative refused with 42501, positive guardian write unaffected, row counts unchanged). | `supabase/migrations/20261208_student_role_boundary.sql`, applied 2026-12-17 as `20261217142100` |
| Suspension is not immediate | A ban stops refreshes; an issued access token lives up to its one-hour lifetime. | `docs/STUDENT_ACCOUNTS.md`, "Recovery and suspension" |
| Rate limiting is per instance | In-memory, so not a global limit. Needs a shared store before launch. | `docs/STUDENT_ACCOUNTS.md` |
| No audit trail for admin actions | Only the private student account log exists. | `docs/ARCHITECTURE_RECONCILIATION.md` |
| No homework, attendance, assessment, subscription or payment | Not implemented at all. | `docs/ARCHITECTURE_RECONCILIATION.md` |

## 6. Rebuilding the schema from the repository

Before 2026-12-08 the repository could not rebuild the database it depends on:
`academy_guardians` and `academy_children`, their own-row policies and the
guardian id-immutability guard existed only in the live project. The parity
migration closes that. The check run on 2026-12-08: every table in `public` and
`private` (15), every policy in `public` (30) and every `academy_*` function
(24) now has a definition in repository SQL.

To rebuild an empty database, apply the files in this order:

1. `supabase/migrations/20261116_guardian_platform_release.sql`
2. `supabase/migrations/20261120_restrict_trigger_execute.sql`
3. `supabase/migrations/20261120_prevent_guardian_record_deletes.sql`
4. `supabase/migrations/20261121_prevent_followup_record_deletes.sql`
5. `supabase/migrations/20261128_student_accounts_private.sql`
6. `supabase/migrations/20261206_student_signup_exemption.sql`
7. `supabase/migrations/20261207_repo_schema_parity.sql`

Every file is additive and guarded, so a fresh database ends up in the same
shape as the preview project. Two things a rebuild cannot produce on its own,
because they are data and not schema: the owner's Auth user, and the admin row
and guardian row that point at it. The platform settings row is schema-side: the
release migration inserts it with `owner_only` and the owner's address already
filled in.

Not done: the rebuild was not executed against a genuinely empty database,
because that needs a separate empty project. The evidence is static parity
(above) plus the fact that the parity file applies to the live project without
changing a single object definition, which shows it reproduces what is there.

## 7. Project state, measured 2026-12-08

| Row counts | Value |
| --- | --- |
| `auth.users` | 1 (the owner) |
| `academy_admins` | 1 |
| `academy_guardians` | 1 |
| `academy_children` | 2 |
| `academy_teachers`, assignments, lessons | 0 |
| `academy_learning_plans`, practice entries | 1, 1 |
| private tables | all empty |

Auth settings as read today: `site_url` is the Vercel preview deployment, the
redirect allow-list names `/auth/callback` and `/teacher-invite`, both of which
exist in the repository; email signup is enabled, confirmation is required, no
custom SMTP, JWT lifetime 3600 seconds, email send rate limit 2 per hour.
`signup_mode` is `owner_only` and the owner email is unchanged. The settings are
maintained by a separate workstream from this one; the 2026-12-06 baseline in
`docs/ARCHITECTURE_RECONCILIATION.md` shows `site_url` still on localhost and a
stale allow-list, which is no longer the case.

## 8. Evidence index

| Document | Holds |
| --- | --- |
| `docs/ARCHITECTURE_RECONCILIATION.md` | The repository against the brief, the live baseline, what is missing |
| `docs/STUDENT_ACCOUNTS.md` | Student account design, the age rule, what is built and what is not |
| `docs/PREVIEW_E2E_TEST_2026-12-06.md` | The end-to-end run, the two defects found and fixed, the reservation design |
| `docs/RLS_PROOF_2026-12-06.md` | First access proof, and what was only proven negatively |
| `docs/RLS_PROOF_2026-12-08_TEACHER_AND_GUARDIAN.md` | Second access proof with real accounts, both directions, and the cleanup |
| `docs/EMAIL_AND_LINKS_SETUP.md` | What email and links need from the application and from the project |
| `docs/MULTI_GUARDIAN_DESIGN.md` | The deferred many-to-many design |
| `supabase/migrations/` | Seven files, each with a header saying whether it is applied |
