# C. Priority roadmap

Ordered by user impact and risk. "Blocked" means it needs the owner's decision
or an external dependency, not more engineering.

## P0 — critical

| # | Item | Why it is P0 | Dependency |
| --- | --- | --- | --- |
| P0-1 | Apply `20261208_student_role_boundary.sql` to the preview project | A student login can make itself a guardian through the Data API and then create children. Small blast radius today (one family) and a hard ceiling on who can exploit it, but it is a privilege-escalation path | **Done and verified 2026-12-17.** Applied with the owner's approval, recorded as `20261217142100`, proven with a refused student write (42501) and an unaffected guardian write, row counts unchanged |
| P0-2 | Green test suite | A red suite means nobody can trust the next change | None — **done in this branch** |

## P1 — high impact

| # | Item | Why | Dependency |
| --- | --- | --- | --- |
| P1-1 | Public copy that matches the product (child logins, payments) | A false trust claim on the homepage is a credibility risk with exactly the audience the academy wants | None — **done** |
| P1-2 | Mobile header that holds at 390 px | The first screen every phone visitor sees currently breaks | None — **done** |
| P1-3 | Error, loading and empty boundaries | One thrown error currently shows a framework error page; portals render blank while the role resolves | None — **done** |
| P1-4 | SEO and indexability: metadata, `robots.txt`, `sitemap.xml`, `noindex` on private routes | The site is invisible to search and the private portals are crawlable | None — **done** |
| P1-5 | Stop shipping the owner's email and the admin bootstrap to the browser | Privacy of the owner's personal address + duplicated authority logic in client code | None — **done** |
| P1-6 | Guardian workspace: saves no longer blank the page | Every save currently destroys the user's context; it is the most-used screen | None — **done** |
| P1-7 | A real contact channel, a price, and a "how it works" path for a visitor who is not ready to register | The single largest conversion gap: one CTA, no information, no way to ask a question | **Implemented** on 2026-12-17: WhatsApp in four places, and the approved price (49 USD / 8 sessions) on the landing and register pages. The remaining half is operational: somebody has to answer the channel, and the price is provisional |
| P1-8 | Guardian password reset | A guardian who forgets the password is locked out permanently | **Blocked on SMTP** (P2-4) |

## P2 — medium

| # | Item | Why | Dependency |
| --- | --- | --- | --- |
| P2-1 | Teacher and admin workspaces: same non-blanking save pattern | Same defect as P1-6, less traffic | None — **done** |
| P2-2 | Shared rate limiter (database or Redis) | Per-instance limiting is not a limit on serverless | Engineering + a store |
| P2-3 | Audit trail for admin actions | Nobody can answer "who suspended this teacher" | Engineering + migration |
| P2-4 | SMTP sender | Unblocks confirmation mail, guardian reset, teacher invites by mail | **Owner**: a sending domain or a provider account |
| P2-5 | CI on push: tests, lint, types, build | Cheap, prevents P0-2 from recurring | **Done and verified** — first run on 2026-12-17 finished green |
| P2-6 | Programme pages for the three subjects | Discovery; needs real copy from the academy, not invented | **Owner's content** |
| P2-7 | Accessibility sweep: `aria-live`, `aria-busy`, skip links | Done for the surfaces touched here (skip links, announced feedback, busy states, described hint). A full audit of the portals is still open | Engineering |

## P3 — optional

| # | Item |
| --- | --- |
| P3-1 | Replace raw UUIDs with a human identifier or nothing — **done** |
| P3-2 | Confirm-before-suspend on teacher accounts — **done** |
| P3-3 | Regroup the three "child" selects on the admin screen |
| P3-4 | Analytics and UTM handling (see deliverable 19) — depends on P1-7 |
| P3-5 | Design Hillclimb rounds, once the owner approves external review |

## Sequence

1. P0-1 (owner) and P0-2 (done) — nothing else should ship before the boundary is closed.
2. P1-1…P1-6 (done in this branch) — public truth, mobile, failures, SEO, privacy, save UX.
3. P1-7, P2-4 (owner decisions) — contact channel and mail.
4. P2-1, P2-5, P2-3 — engineering quality.
5. P2-6, P3-4 — growth work that depends on content and a channel.
