# Deliverable 23 — Deployment instructions

**No deployment was performed for this work.** This is the procedure for
whoever deploys the branch, with the traps written down.

## 1. Local check

```bash
git fetch origin
git checkout preview/platform-transformation-20261216
npm ci
npm test              # expect 66/66
npm run lint
npx tsc --noEmit
npm run build
```

## 2. Environment

Required for anything that talks to Supabase (see `.env.example`):

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The **preview** project `dyyvpcntbbwbuzskiidb`, never production |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same project |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Student login, invites, recovery and status all need it |
| `NEXT_PUBLIC_SITE_URL` | **Now load-bearing for SEO**: `robots.txt` and `sitemap.xml` are generated from it, and it is the base for canonical and OpenGraph URLs. Without it they fall back to `http://localhost:3000` |
| `NEXT_PUBLIC_ACADEMY_PREVIEW` | `true` only on a private preview |

## 3. Deploying to Vercel — the trap that already cost this project a day

Vercel **blocks** a deployment whose commit author email is not the repository
owner's, and silently keeps the previous build live. The commits on this branch
are authored by `agent@instinct.local`, so a preview build of this branch will
be blocked as-is. Before deploying, either:

- amend the author to the repo identity (`ilmamalonline-cpu
  <ilmamalonline@gmail.com>`), or
- add the agent address to the project's allowed authors.

Check the deployment state, not the alias: a blocked build serves the old
bundle and looks healthy.

## 4. After the deploy, click these in order

1. `/` at phone width: header on one row, subjects section, no false claims.
2. `/robots.txt` and `/sitemap.xml`: they must show the **deployment's** origin,
   not localhost. If they show localhost, `NEXT_PUBLIC_SITE_URL` is missing.
3. `/login`: `noindex, nofollow` in the head.
4. Guardian sign-in → select a child → save the weekly goal: the page must not
   return to the skeleton and the child must stay selected.
5. Guardian profile completion (an account with no guardian row) → must land on
   `/dashboard` and resolve to the right portal.
6. Trigger one error on purpose (a bad child id in the URL is enough) and
   confirm the new error screen appears instead of the framework default.

## 5. What this branch does not change

- No migration. `20261208_student_role_boundary.sql` stays unapplied.
- No environment variable, no billing setting, no Supabase project setting.
- No change to `main`. Merging is a separate decision that should follow the
  click-through above.

## 6. Rollback

The branch is additive. Reverting the merge commit restores the previous
behaviour exactly; nothing in the database was touched, so there is no data to
restore.
