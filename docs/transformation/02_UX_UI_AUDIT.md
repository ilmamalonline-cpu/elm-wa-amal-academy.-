# Deliverable 2 — UX/UI audit

Evidence: the rendered build, captured at 390×844 (phone), 390×2600 (full page)
and 1280×900 (desktop) on 2026-12-16 before any change. Screenshots live in
`docs/transformation/evidence/before/`. Anything below that is not in a
screenshot was read in the component source and is cited.

## 1. The five personas

### First-time visitor (`/`)

What works: the value proposition is legible in one screen — one guardian
account, children managed under it, sessions and outcomes, materials stay in
Zoom. The palette reads as considered rather than template-generated. Arabic
typography (Amiri display + Tajawal body) is distinctive.

What fails, in the order a visitor meets it:

1. **The phone header breaks.** At 390 px the logo lockup wraps to three lines
   ("أكاديمية / علم وعمل / Elm wa Amal Academy"), the language toggle is
   squeezed between it and a two-line primary button. Three competing elements
   share one row and none of them wins. This is the first thing every phone
   visitor sees.
2. **A false claim sits directly under the buttons**: "لا حسابات للأطفال"
   ("no child logins"). Student logins have existed since 2026-12-06
   (`docs/STUDENT_ACCOUNTS.md`). A trust-building line that is untrue is worse
   than no line.
3. **"المدفوعات تجريبية فقط"** ("payments are simulated only") appears in the
   footer and again as a chip in every portal header. There is no payment
   feature at all — not simulated, not real. The sentence answers a question
   nobody asked and implies a checkout that does not exist.
4. **No next step for someone who is not ready to register.** The page offers
   one path: create a guardian account. There is no programme detail, no
   "how it works" beyond three cards, no FAQ, no contact channel. For a Gulf
   family evaluating a Quran academy, the trust questions are "who teaches",
   "what happens in the first week", "how do I ask a question" — none are
   answered or even routed.
5. **No proof of any kind.** No teachers, no numbers, no testimonials. That is
   correct — inventing them would be worse — but it means the only trust signal
   is the design itself.

### Prospective student

There is no student-facing discovery path at all: no programme pages, no
levels, no "what you will learn". The platform's own model (guardian-first,
materials in Zoom) makes this defensible, but the three subjects it actually
teaches (Quran, Tajweed, Nur al-Bayan — `lib/academy/domain.ts:22-28`) are not
described anywhere a visitor can see. A parent arriving from Instagram cannot
find out what "نور البيان" means here.

### Enrolled student (`/dashboard/student`)

The portal is a single card that says "your account is active", plus three
bullets explaining what is *not* on the platform. It is honest and it is a dead
end: no username reminder, no teacher name, no next session, no way to ask for
help. Every other portal has a header with a role label; the student sees the
same shell, which is right, but the body gives them nothing to do.

### Teacher (`/dashboard/teacher`)

The workflow is coherent: assigned children on one side, sessions on the other,
outcome entry unlocked only after a session ends (a genuinely good rule,
`TeacherWorkspace.tsx`). Two problems: the header shows the teacher's raw UUID
as "Account ID", which means nothing to a teacher; and after every save the
whole workspace collapses to a loading line and re-fetches.

### Administrator (`/dashboard/admin`)

Dense but organised: invitations, teachers, assignment, scheduling, student
logins, notes, session list. Issues: the same raw-UUID display; three different
selects named "child" bound to two separate state variables (`childId` and
`loginChildId`) with no visual grouping, so the same word appears three times
with different effects; and suspending a teacher is a one-tap action with no
confirmation and no undo.

## 2. Cross-cutting UI findings

| # | Sev | Finding | Where |
| --- | --- | --- | --- |
| U1 | P1 | Mobile header overflows and wraps at 390 px (logo, toggle, CTA) | `app/page.tsx:24-27` |
| U2 | P1 | Public copy contradicts the product (child logins, simulated payments) | `app/page.tsx:36`, `app/page.tsx:41`, `components/dashboard/PortalShell.tsx:31-33` |
| U3 | P1 | A save blanks the page and loses scroll position and the selected child | `GuardianWorkspace.tsx:39` + every mutation handler |
| U4 | P1 | No error boundary: one thrown error in a portal shows Next's default error screen | whole `app/` |
| U5 | P1 | No loading boundary: server-rendered portals show nothing while the role lookup resolves | whole `app/` |
| U6 | P2 | Notices and errors are announced only visually in several forms; no `aria-live` region | `GuardianWorkspace.tsx` notice block, `StudentLoginCard.tsx` |
| U7 | P2 | No skip link; keyboard users tab through the header on every page | `PortalShell.tsx`, `app/page.tsx` |
| U8 | P2 | Submit buttons do not expose `aria-busy`; the only busy signal is the label change | all forms |
| U9 | P2 | Student portal is a dead end | `app/dashboard/student/page.tsx` |
| U10 | P3 | Raw UUIDs shown as user-facing identifiers | `TeacherWorkspace.tsx`, `AdminWorkspace.tsx` |
| U11 | P3 | Three "child" selects, two state variables, no grouping | `AdminWorkspace.tsx` |

## 3. Design system assessment

Already present and worth keeping: colour tokens with a stated rationale,
typographic scale through Tailwind, `--radius-*`, `--shadow-*`, a global
`:focus-visible` ring, a reduced-motion block, and four component classes
(`.card`, `.btn-primary`, `.btn-secondary`, `.input-field`, `.badge-gold`).

Missing, and added in this branch:

- **Semantic feedback colours as components.** Every error and notice in the
  app is a hand-written `<p className="rounded-lg bg-danger/10 …">` with small
  variations. There was no single alert component, so the same message rendered
  at four different sizes.
- **A field pattern.** Labels, hints and inputs are re-assembled by hand in
  eight forms; the hint line under the student username exists once and nowhere
  else.
- **A skip link and a main landmark contract.**
- **A documented rule for what gold means.** Gold currently appears on badges,
  CTA hovers, gradient bars, the hero ring and body-copy highlights, which
  dilutes it. The design-system document fixes its meaning: gold marks
  achievement and the single primary action, nothing else.

## 4. What was deliberately not changed

- The palette, the fonts and the brand mark. The owner has an identity in use
  (`SoundWaveMark`, green/gold/parchment); the brief says improve what exists
  unless there is a reason for a deeper rebrand, and there is none.
- The information architecture of the four portals. It matches the database's
  access model, and rearranging it without user evidence would be guesswork.
- Anything requiring data the platform does not have (teacher names, photos,
  testimonials, prices).
