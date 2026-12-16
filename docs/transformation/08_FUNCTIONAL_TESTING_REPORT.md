# Deliverable 6 — Functional testing report

Run on 2026-12-16 against a production build of the branch
(`next build` then `next start`), with placeholder Supabase environment values.
Nothing here is inferred: each row is a command that was run and its output.

## What was executed

| Area | Check | Result |
| --- | --- | --- |
| Public routing | `GET /` | 200 |
| | `GET /login` | 200 |
| | `GET /register` | 200 |
| | `GET /student-login` | 200 |
| | `GET /student-activate` | 200 |
| | `GET /student-reset` | 200 |
| | `GET /teacher-invite` | 200 |
| | `GET /nope` | 404, rendered by `app/not-found.tsx` |
| Private routing | `GET /dashboard` with no session | 307 → `/login` |
| | `GET /dashboard/guardian` with no session | 307 → `/login` |
| | `GET /dashboard/admin` with no session | 307 → `/login` |
| API input handling | `POST /api/student-login` with `{}` | 400 |
| | `POST /api/student-invite` with `{}` | 400 |
| | `POST /api/student-recovery` with `{}` | 400 |
| | `POST /api/student-status` with `{}` | 400 |
| SEO surface | `GET /robots.txt` | 200, disallows the private paths |
| | `GET /sitemap.xml` | 200, four public URLs |
| Document head | `/` | `أكاديمية علم وعمل \| Elm wa Amal Academy` |
| | `/login` | `تسجيل الدخول \| أكاديمية علم وعمل`, `robots: noindex, nofollow` |
| | `/register` | `إنشاء حساب وليّ أمر \| …` |
| | `/student-login` | `دخول الطالب \| …` |
| Accessibility landmarks | `/` | skip link present, `id="main"` present once |
| Rendering, phone | `/` at 390×844 | header on one row, no wrap, CTA visible |
| Rendering, desktop | `/` at 1280×900 | brand, nav, actions balanced |
| Rendering, phone | `/login` at 390×844 | unchanged from before (pixel comparison by eye) |
| Rendering, phone | `/student-login` at 390×900 | format hint sits under the username field, right-aligned in RTL |

## What could not be executed, and why

The authenticated product — guardian workspace, teacher workspace, admin
workspace, student portal, and every API route behind a session — **was not
exercised end to end**. Three reasons, all real:

1. This workspace holds no Supabase credentials for the preview project, and
   this task is scoped to the repository.
2. Public sign-up is `owner_only`, so no test account can be created without
   changing a database setting, which is out of scope.
3. The only existing accounts belong to the owner and to two children; using
   them would mean acting inside a real family's data.

What that means for the changes that touch those screens:

| Change | Confidence |
| --- | --- |
| `Alert` component and `field-label` class | High — pure markup, identical classes, build clean, login page visually unchanged |
| Metadata and `noindex` on portals | High — verified by curl on the same route files |
| Guardian workspace save behaviour | **Medium** — the diff is small and mechanical (a `quiet` flag on the refresh, functional `setSelectedId`), it type-checks and builds, but nobody has clicked "Save" with a live session. This is the first thing to click through on the preview deploy |
| Guardian skeleton and `aria-busy` | **Medium** — same reason; the loading branch is not reachable without a session |
| Teacher and admin quiet refresh, skeletons | **Medium** — same reason; mechanical change, type-checks and builds, not clicked with a live session |
| Teacher suspension confirmation | **Medium** — the state machine is local and simple, but the click path was not run |
| Student hint `aria-describedby` | High — visible on the rendered page, asserted by a test |
| Removal of the client admin bootstrap | High — `owner-bootstrap.test.mjs` exercises the server path that replaces it, including the two failure directions |

## Regression risk

The two changes that could regress a real user journey are #13/#14 (guardian
workspace) and #9 (profile completion now routes to `/dashboard` instead of a
hard-coded admin path). Both are listed in `14_OUTSTANDING_ISSUES.md` as
"verify on preview before merge", with the exact steps to click.
