# Deliverable 22 — Remaining recommendations

Ordered by value per unit of effort. Each one says what it needs.

## Next two weeks

1. **Apply O1's migration** (owner). One file, already validated in rolled-back
   transactions, reversible by dropping the trigger.
2. **Click through the two changed journeys on a preview deploy** (engineering,
   30 minutes). Listed in `14_OUTSTANDING_ISSUES.md`.
3. **Wire SMTP** (owner + engineering). Until then, every flow that depends on
   email is theoretical, including guardian password reset.
4. **Answer the WhatsApp channel.** It is now published in four places; an
   unanswered number costs more trust than none, so this is the follow-through
   that matters.

## Next month

5. **Programme pages** for the three subjects, with copy from the academy. This
   is the single biggest SEO and conversion win available, because the subject
   names are what families search for.
6. **CI**: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` on
   every push. A red suite sat unnoticed on this branch for eight days.
7. **A shared rate-limit store** before any public sign-up is enabled.
8. **An audit trail** for administrative actions: who suspended a teacher, who
   scheduled a session, who issued an invite.
9. **Teacher/admin save behaviour** and the small UI cleanups (UUIDs,
   confirmation on suspend, grouped child selects).

## Later

10. **Analytics** per deliverable 19, self-hosted, after the consent decision.
11. **Design Hillclimb** once the owner approves external review: the platform
    now has a stable baseline worth scoring.
12. **Homework, attendance, assessment, payments** — the four features the
    product brief of 28 Nov described and the platform does not have. These are
    product decisions with real scope; they should be sequenced against the
    owner's teaching capacity, not against the codebase's convenience.

## Two habits worth keeping

- Every claim on a public page must be checkable in the product. The two false
  claims removed here survived for weeks because nobody re-read the page after
  student logins shipped.
- Tests that assert on prose (a header comment, a status line) go stale the
  moment the prose changes. Assert on behaviour or on structure instead; that is
  what the replacement assertions do.
