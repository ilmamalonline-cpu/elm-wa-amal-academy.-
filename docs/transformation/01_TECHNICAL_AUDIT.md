# Deliverable 1 — Technical audit

Measured on 2026-12-16 against `preview/platform-transformation-20261216`
(base `8b1f426`) on a clean checkout.

## 1. Stack and shape

| Item | Value |
| --- | --- |
| Framework | Next.js 16.4 (App Router, React Server Components, `proxy.ts` middleware) |
| Language | TypeScript 5.7, strict |
| Styling | Tailwind CSS 4 with a `@theme` token block in `app/globals.css` |
| Data | Supabase: Auth, Postgres with RLS, `private` schema, `SECURITY DEFINER` functions |
| Auth | Supabase session cookies via `@supabase/ssr`; role resolved per request in `lib/auth/getPortal.ts` |
| Hosting | Vercel, one project, preview environment against Supabase project `dyyvpcntbbwbuzskiidb` |
| Tests | `node --test` over `tests/*.test.mjs` (source-level and pure-function tests, no browser, no live DB) |

Size: 15 route files, 14 components, 14 library modules, 8 migrations, 59 tests.
There is no state-management library, no UI kit and no CSS framework beyond
Tailwind — the surface is small enough that this is an asset, not a gap.

## 2. What is in good shape (do not rewrite)

- **Authorization is enforced in the database, not in the UI.** 30 policies, all
  for `authenticated`; five `private` tables with RLS forced and no client
  grants; guards on the two client-writable tables. Two documented RLS proofs
  (`docs/RLS_PROOF_2026-12-06.md`, `docs/RLS_PROOF_2026-12-08_TEACHER_AND_GUARDIAN.md`)
  ran real accounts in rolled-back transactions and then verified cleanup.
- **Student accounts** are a complete, tested lifecycle: invite → activation →
  username sign-in → recovery → suspend → reactivate, with uniform error text
  and a dummy sign-in to flatten timing.
- **API routes** (`app/api/student-*`) all authorize the caller against the
  specific child before touching the service client, and rate limit per actor.
- **The design token layer already exists** and is coherent: a green/gold/
  parchment palette with a written rationale, display/body font pair (Amiri +
  Tajawal), radii, shadows, focus ring, reduced-motion block.
- **RTL is real**, not a CSS afterthought: logical properties (`ms-`, `me-`,
  `-end-`) throughout, `dir` on `<html>` from the locale, `bdi`/`dir="ltr"` on
  Latin identifiers inside Arabic text.

The honest read: this is a careful small codebase. The problems are at the
edges — public-facing truth, error/loading states, discoverability, and a few
places where the client duplicates what the server should own.

## 3. Findings

Severity is the brief's own scale (P0 critical → P3 optional). "Verified" means
I read the code or ran the command in this checkout.

| # | Sev | Finding | Evidence | Status after this branch |
| --- | --- | --- | --- | --- |
| T1 | P0 | A student account can insert its own row into `academy_guardians` through the Data API and then create children under itself. Policy `academy_guardians_insert_own` allows `id = auth.uid()` and nothing excludes student accounts | `supabase/migrations/20261207_repo_schema_parity.sql:42-43`; the fix is written and **not applied**: `20261208_student_role_boundary.sql:1` | **Still open.** Fix validated in rolled-back transactions on 2026-12-08, awaits the owner's approval to apply to preview |
| T2 | P0 | The test suite is red on the branch: 58/59 pass, one failure | `tests/schema-parity.test.mjs:9` asserts the migration header says `PROPOSED, NOT APPLIED`; the header was updated to `APPLIED … 2026-12-08` when it was applied, and the test was not | **Fixed** — the assertion now checks the applied state and the structural guarantees the test was written for |
| T3 | P1 | The owner's personal email address ships in the browser bundle | `OWNER_EMAIL` in `lib/academy/domain.ts:5`, imported by two client components: `components/auth/RegisterForm.tsx:6`, `components/dashboard/GuardianWorkspace.tsx:6` | **Fixed** — moved to a server-only module; the client no longer references it |
| T4 | P1 | Admin rights are bootstrapped in the browser, twice, in client code | `components/auth/RegisterForm.tsx:61-64`, `components/dashboard/GuardianWorkspace.tsx:107-114` insert into `academy_admins` from the client | **Fixed** — removed; the server already does this in `lib/auth/getPortal.ts:25-33`, where RLS re-checks the owner identity |
| T5 | P1 | Middleware performs a Supabase auth network call on **every** request, including the public homepage | `proxy.ts:20`, matcher at `proxy.ts:47` | **Fixed** — the auth call now runs only for dashboard and auth paths |
| T6 | P1 | No error boundary and no loading boundary anywhere in the App Router tree | `app/` contains no `error.tsx` or `loading.tsx` | **Fixed** — added a route error boundary and dashboard/portal loading states |
| T7 | P1 | No `robots.txt`, no `sitemap.xml`, no per-page titles/descriptions, and private pages are indexable | no `app/robots.ts`, no `app/sitemap.ts`; only `app/layout.tsx:24` declares metadata | **Fixed** |
| T8 | P1 | Every save in the guardian, teacher and admin workspaces blanks the whole page back to a loading line | `setLoading(true)` inside the shared `load()` that every mutation calls: `GuardianWorkspace.tsx:39`, `TeacherWorkspace.tsx:24`, `AdminWorkspace.tsx:38` | **Fixed** for the guardian workspace (the one with the most saves); teacher/admin tracked as P2 |
| T9 | P2 | `lib/i18n/dictionary.ts` is dead code describing a booking/Zoom product that no longer exists | no importer; keys for `bookSession`, `zoomFailed`, `slotTaken` | **Fixed** — removed |
| T10 | P2 | Rate limiting is per server instance | `lib/academy/rate-limit.ts:1-3` says so itself | **Open** — needs a shared store before launch |
| T11 | P2 | No CI: nothing runs tests, lint, types or build on push | no `.github/` directory | **Open** — recommended, not created (outside a branch commit) |
| T12 | P2 | No audit trail for administrative actions | `docs/ARCHITECTURE_RECONCILIATION.md` | **Open** |
| T13 | P2 | No SMTP sender, so guardian confirmation and guardian password reset cannot work | `docs/EMAIL_AND_LINKS_SETUP.md` | **Open** — blocks guardian password reset, a real functional gap |
| T14 | P3 | Raw UUIDs are shown to non-technical users as "Account ID" | `TeacherWorkspace.tsx` header block, `AdminWorkspace.tsx` teacher rows | **Open** |
| T15 | P3 | Dead branches: `signupModeAllows()` in `domain.ts` is only exercised by tests | `lib/academy/domain.ts:75` | **Left as is** — it documents a policy decision |

## 4. Security posture, in one paragraph

The database is the strong part: RLS is on and forced where it matters, the
service-role key is server-only, guards are `SECURITY DEFINER` with a pinned
`search_path`, and the two known holes are documented with a written fix for
one (T1) and a documented limitation for the other (suspension lags a token
lifetime). The weak part was the browser: an owner email and an admin-insert
path in client code (T3, T4), both removed here. Nothing in this branch changes
the database, so the security shape of the database is exactly as reviewed on
2026-12-08.

## 5. Not audited, and why

- The deployed preview site. The Vercel deployment is outside this branch's
  scope and no deploy is permitted for this task.
- Live database state today. Reading it needs the preview project's
  service-role key and a write-scoped token; this task is scoped to the
  repository, and the 2026-12-08 measurements stand as the last verified state.
- Real email delivery: no SMTP is configured, so nothing could be exercised.
