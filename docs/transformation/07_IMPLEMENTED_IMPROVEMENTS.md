# Deliverable 5 — Implemented improvements

Every item below is in the branch, built, and covered by the test run in
`09_TECHNICAL_TESTING_REPORT.md`. "Verified how" says what was actually run.

| # | Change | Files | Why | Verified how |
| --- | --- | --- | --- | --- |
| 1 | Fixed the stale parity test that made the suite red | `tests/schema-parity.test.mjs` | A red suite blocks every later claim | `npm test` → 66/66 pass |
| 2 | Added a source-level boundary test | `tests/platform-boundaries.test.mjs` | The rules below are structural; this keeps them from silently regressing | `npm test` |
| 3 | Homepage copy now matches the product: student logins exist and are guardian-controlled; the "payments are simulated" line is gone | `app/page.tsx` | A false trust claim aimed at the exact audience | Rendered page read at 390px and 1280px |
| 4 | Subjects section: Quran, Tajweed, Nur al-Bayan, each with a factual one-line description | `app/page.tsx` | Three subjects were taught and described nowhere; a visitor from social media had no way to learn what they are | Screenshot `after/home-390-tall.png` |
| 5 | Mobile header no longer wraps: compact brand, toggle, one short CTA, full label from `sm` up | `app/page.tsx` | It broke into three lines at 390px | Screenshots before/after at 390×844 |
| 6 | Desktop nav to the two in-page sections | `app/page.tsx` | Gives a not-ready visitor somewhere to go | Screenshot `after/home-1280.png` |
| 7 | The owner's address moved to a server-only module | `lib/academy/owner.ts`, `lib/academy/domain.ts`, `lib/auth/getPortal.ts` | It was bundled into browser JavaScript | Test asserts no Client Component imports it or contains it |
| 8 | Administrator bootstrap removed from the browser | `components/auth/RegisterForm.tsx`, `components/dashboard/GuardianWorkspace.tsx` | Authority granted from client code is duplicated authority; the server already does it under RLS | Test asserts no Client Component inserts into `academy_admins`; existing `owner-bootstrap.test.mjs` still passes |
| 9 | Guardian profile completion now routes to `/dashboard` and lets the server choose the portal | `components/dashboard/GuardianWorkspace.tsx` | Removes the last client-side owner check | `owner-bootstrap.test.mjs`, build |
| 10 | Middleware skips the Supabase session call on public pages | `proxy.ts` | Every visitor to the landing page paid a network round-trip to Supabase | Test asserts the early return precedes client creation; `/` returns 200 |
| 11 | Route error boundary | `app/error.tsx` | One thrown error previously showed the framework's default screen | Build; rendered only on error (not force-triggered) |
| 12 | Dashboard loading skeleton | `app/dashboard/loading.tsx` | A dashboard navigation showed nothing while the role resolved | Build; route present |
| 13 | Guardian workspace: saves no longer blank the page | `components/dashboard/GuardianWorkspace.tsx` | Every save destroyed scroll position and the selected child | `npm run build`; behaviour traced in the diff (not exercised with a live session) |
| 14 | Guardian workspace skeleton on first load, `role="status"` + `aria-busy` | same | The only loading state was one grey sentence | Rendered only with a session (see the testing report's limits) |
| 15 | One `Alert` component for all feedback | `components/ui/Alert.tsx` + 11 call sites | The same message rendered at four different sizes | Build; test asserts the three workspaces use it |
| 16 | One `field-label` class across the three auth forms | `components/auth/*.tsx`, `app/globals.css` | Eight forms re-typed the same four classes | Visual check: login page pixel-identical to before |
| 17 | Skip link + `id="main"` / `id="portal-main"` | `app/page.tsx`, `components/dashboard/PortalShell.tsx` | Keyboard users tabbed through the header on every page | `curl` shows the skip link and the main landmark |
| 18 | Metadata: `metadataBase`, title template, OpenGraph, theme colour | `app/layout.tsx` | The site had one title and no canonical base | `<title>` per route confirmed by curl |
| 19 | Per-page titles, and `noindex, nofollow` on every private route | `app/*/page.tsx`, `app/dashboard/*/page.tsx` | Private portals were indexable | `curl /login` shows the robots meta; test asserts all ten routes |
| 20 | `robots.txt` and `sitemap.xml` | `app/robots.ts`, `app/sitemap.ts` | Neither existed | Both fetched and read |
| 21 | Removed the dead booking/Zoom dictionary | `lib/i18n/dictionary.ts` | 142 lines describing a product that was archived | Test asserts the file is gone; no importer |
| 22 | Status tokens + `.alert*`, `.field-*`, `.skeleton`, `.skip-link` | `app/globals.css` | The design system had no feedback or loading primitives | Rendered pages |
| 23 | Teacher workspace: saves no longer blank the page; skeleton on first load; `aria-busy` on the container | `components/dashboard/TeacherWorkspace.tsx` | Same defect as the guardian workspace | Build + test asserting the quiet-refresh pattern |
| 24 | Admin workspace: saves no longer blank the page; skeleton; default selections no longer re-trigger the fetch | `components/dashboard/AdminWorkspace.tsx` | Every admin save collapsed the whole screen and re-ran five queries | Build + test |
| 25 | Raw UUIDs removed from what a person sees (teacher header now shows the schedule time zone; teacher rows show status) | `TeacherWorkspace.tsx`, `AdminWorkspace.tsx` | A UUID is not an identifier a teacher or an admin can use | Test asserts no `<code>` block renders an id |
| 26 | Suspending a teacher asks once, in place (confirm / cancel) | `AdminWorkspace.tsx` | One tap removed a teacher's access with no undo | Test |
| 27 | Student username format hint programmatically tied to its field; `aria-busy` on the three auth submit buttons | `StudentLoginForm.tsx`, `LoginForm.tsx`, `RegisterForm.tsx` | The hint was visible but invisible to a screen reader | Test + rendered page |
| 28 | CI workflow: tests, lint, types, build on every push | `.github/workflows/ci.yml` | A red suite went unnoticed for eight days | **Ran green on the first push, 2026-12-17** (`ci` on `def56e6`, completed success) |
| 29 | The approved slogan and promise on the public page: H1 is «أكاديمية علم وعمل لتعليم القرآن الكريم», the hero states a comprehensive academy with Tajweed as its main programme, and Tajweed leads the subjects section marked «البرنامج الرئيسي» | `app/page.tsx`, `app/layout.tsx` (title, description, OpenGraph) | The page described articulation correction only; the owner's official promise is broader | Rendered at 390px and 1280px; tests assert the slogan and the main-programme marker |
| 30 | A real contact channel: WhatsApp link `https://wa.link/lhspfv` and +20 112 181 2422, in the hero, the footer, the register page and the login page, all from one constant | `lib/academy/contact.ts`, `app/page.tsx`, `app/register/page.tsx`, `app/login/page.tsx` | The largest conversion gap was that a visitor who was not ready to register had no way to ask anything. It also gives a stuck user a path while email does not work | The link was checked before publishing: it 301s to `api.whatsapp.com/send?phone=201121812422` with the academy's greeting; tests assert one constant is used everywhere and no hand-built `wa.me` URL exists |

| 31 | The student role boundary applied to the preview database (owner-approved 2026-12-17) | `supabase/migrations/20261208_student_role_boundary.sql` (header now records the application) | A student login could make itself a guardian through the Data API and then create children | Applied through the Supabase Management API, recorded as `20261217142100`, then proven in rolled-back transactions: student insert refused with `42501 ACADEMY_STUDENT_ACCOUNT_CANNOT_HOLD_GUARDIAN_PROFILE`; the existing guardian still updated its own row (1 row); counts unchanged (1 user, 1 guardian, 2 children, 0 credentials) |

| 32 | The price is published: a pricing section on the landing page and a line on the register page, both from one constant (`lib/academy/pricing.ts`) | `lib/academy/pricing.ts`, `app/page.tsx`, `app/register/page.tsx` | A parent could not find out what the academy costs anywhere; that is a trust gap, not a missing feature | Rendered at 390px and 1280px and read by eye. The card says plainly that payment is arranged with the academy and that the platform takes no payments online, so nothing looks like a checkout. A test asserts the price comes from the constant and that no payment action exists |

## What was not implemented, and why

- **Guardian password reset.** Needs an SMTP sender that does not exist.
- **A contact channel on the site.** The academy's WhatsApp number exists, but
  publishing it is the owner's decision; a wrong or unmonitored number is worse
  than none.
- **Teacher/admin non-blanking saves.** Same defect as the guardian workspace,
  lower traffic; sequenced as P2-1.
- **Anything requiring invented data**: teacher names, testimonials, prices,
  student counts. None were added anywhere.
