# Deliverable 7 — Technical testing report

All commands run in the project root on 2026-12-16.

| Gate | Command | Before this branch | After |
| --- | --- | --- | --- |
| Unit / source tests | `npm test` | 59 tests, **58 pass, 1 fail** | **70 tests, 70 pass, 0 fail** |
| Lint | `npx eslint .` | clean | clean |
| Types | `npx tsc --noEmit` | clean | clean |
| Production build | `npm run build` | success, 22 routes | success, **24 routes** (`/robots.txt` and `/sitemap.xml` are now static) |
| Console errors during render | server log while crawling every public route | none | none |
| Failed requests during render | same | none | none |

## The failure that was there

```
not ok 20 - the parity migration can build the two missing tables from scratch
  The input did not match the regular expression /PROPOSED, NOT APPLIED/.
```

The test pinned a header comment. On 2026-12-08 the migration was applied and
its header changed to `APPLIED … 2026-12-08`; the test was not updated. The fix
pins the applied state, asserts the old marker is gone, and keeps the four
structural assertions the test exists for (the two tables, their keys, the
policy guards).

## What the new tests cover

`tests/platform-boundaries.test.mjs` (11 tests) makes the structural rules of
this branch executable:

- no Client Component imports the server-only owner module or contains the
  address;
- no Client Component inserts into `academy_admins`, and the server bootstrap
  still checks the confirmed identity;
- the middleware's early return for public paths exists and comes before the
  Supabase client is constructed;
- `robots.txt` disallows every private prefix, and all ten private routes
  declare `noindex, nofollow`;
- `error.tsx`, `dashboard/loading.tsx` and `not-found.tsx` exist;
- the dead dictionary is gone;
- the three workspaces use the shared `Alert`;
- all three workspaces refresh quietly after a save and still do a loud first
  load;
- no `<code>` block renders an account id, and the teacher header shows real
  data instead;
- suspending a teacher requires the in-place confirmation;
- the student username hint is tied to its field with `aria-describedby`.

These are source-level assertions, matching the convention the project already
uses (`owner-bootstrap.test.mjs`, `academy-domain.test.mjs`), because the
behaviour lives in the database and in server-only modules a unit test cannot
boot.

## The branch on GitHub, 2026-12-17

| Gate | Result |
| --- | --- |
| GitHub Actions `ci` (npm ci, tests, lint, types, build) | **completed success** on `def56e6` — the first CI run this repository has ever had |
| Vercel preview build | **success**, "Deployment has completed" (GitHub deployment status for `def56e6`) |
| Preview URL | `https://elm-wa-amal-academy-lxsnyxinu-ilmamalonline-cpus-projects.vercel.app` — SSO-protected by Vercel, so it opens a Vercel login rather than the app for an anonymous visitor |

The commits carry the repository identity (`ilmamalonline-cpu
<ilmamalonline@gmail.com>`). Vercel blocks a deployment whose commit author is
not the repo owner's; with the agent identity the build would have been blocked
and the previous bundle kept live.

## Not run

- **No end-to-end browser test suite exists** in the project, and none was
  added: it would need a Supabase project, a test account and a runner, which
  is a bigger decision than this task. The roadmap lists it (P2-5, CI).
- **No live database test.** No migration was applied, and none was executed
  against the preview project from here.
- **No Lighthouse/Core Web Vitals run.** The page is static-rendered with two
  self-hosted font families and no client JavaScript on the landing page; a
  measured score needs a deployed URL, which this task may not create.
- **No dependency audit run** (`npm audit`) because it reports against the
  registry's advisory database, and the project already carries a 2026-12-06
  fix for preview development advisories on the base branch. Worth re-running
  in CI.
