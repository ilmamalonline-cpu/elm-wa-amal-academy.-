# Deliverable 21 — Outstanding issues

## Closed on 2026-12-17

The student role boundary was applied to the preview project with the owner's
approval and verified in rolled-back transactions (a student account's own
guardian insert refused with 42501; an ordinary guardian write unaffected; row
counts unchanged: 1 user, 1 guardian, 2 children, 0 credentials). Recorded in
`supabase_migrations.schema_migrations` as `20261217142100`. The preview project
itself was **ACTIVE_HEALTHY** throughout — an earlier note in this file that it
looked paused was wrong, and is corrected here.

## Needs the owner before anything else

| # | Issue | What is needed | Risk if ignored |
| --- | --- | --- | --- |
| O1 | No SMTP sender | A sending domain or provider account | No confirmation mail, no guardian password reset, no email-based invitations |
| O2 | The price is published but provisional (49 USD / 8 sessions, owner-approved 2026-12-17) | A final decision before launch, and how payment is actually collected (there is no payment system; it is arranged outside the platform) | A provisional price shown as final is a promise the academy then has to honour or walk back |
| O3 | Nobody is answering the published WhatsApp channel yet | The academy's commitment to reply | The channel is live in four places; an unanswered number costs more trust than none |

## Needs engineering (no decision required)

| # | Issue | Where it is tracked |
| --- | --- | --- |
| O4 | Rate limiting is per server instance, not global | P2-2 |
| O5 | No audit trail for admin actions | P2-3 |
| O6 | No analytics or UTM handling | Deliverable 19, blocked on the consent decision |

## Must be checked on a preview deploy before merge

These three changes touch a real user journey and were **not** exercised with a
live session (see the functional testing report):

1. **Save behaviour, all three workspaces.** As a guardian: select a child, save
   the weekly goal, confirm the page does not return to the skeleton, the child
   stays selected and the confirmation appears. As a teacher: record an outcome
   and confirm the session list keeps its place. As an admin: create an
   invitation, assign a teacher, schedule a session, and confirm the counts and
   lists refresh without the screen collapsing.
2. **Teacher suspension.** Click "تعليق الحساب": it must ask for confirmation in
   place, and only the second click may suspend.
3. **Profile completion routing.** With an account that has no guardian row,
   complete the profile and confirm it lands on `/dashboard` and resolves to the
   right portal for that account.

## Known limits of this work

- No end-to-end browser test exists, so "it works" for the authenticated screens
  rests on types, build and code review.
- The design review is the author's own. No independent council ran (see
  `18_HILLCLIMB_PREP.md`), so no independent score exists and none is claimed.
