# Deliverable 21 — Outstanding issues

## Needs the owner before anything else

| # | Issue | What is needed | Risk if ignored |
| --- | --- | --- | --- |
| O1 | A student login can insert itself into `academy_guardians` and then create children through the Data API | Approval to apply `supabase/migrations/20261208_student_role_boundary.sql` to the preview project | A privilege-escalation path that a student could reach with a browser console. Small today (one family), permanent once real families onboard |
| O2 | No SMTP sender | A sending domain or provider account | No confirmation mail, no guardian password reset, no email-based invitations |
| O3 | No contact channel on the site | Which channel, and who answers it | Every visitor who is not ready to register is lost silently |
| O4 | No pricing statement | The academy's actual fee model, or an explicit "on request" | A parent assumes the worst and leaves |

## Needs engineering (no decision required)

| # | Issue | Where it is tracked |
| --- | --- | --- |
| O5 | Teacher and admin workspaces still blank the page on save | P2-1 |
| O6 | Rate limiting is per server instance, not global | P2-2 |
| O7 | No audit trail for admin actions | P2-3 |
| O8 | No CI: tests, lint, types and build run only by hand | P2-5 |
| O9 | Raw UUIDs shown as user-facing identifiers in teacher/admin | P3-1 |
| O10 | Suspending a teacher has no confirmation and no undo | P3-2 |
| O11 | No analytics or UTM handling | Deliverable 19, blocked on O-decisions |

## Must be checked on a preview deploy before merge

These two changes touch a real user journey and were **not** exercised with a
live session (see the functional testing report):

1. **Guardian save behaviour.** Sign in as a guardian, select a child, save the
   weekly goal, and confirm: the page does not return to the skeleton, the
   selected child stays selected, and the confirmation message appears.
2. **Profile completion routing.** With an account that has no guardian row,
   complete the profile and confirm it lands on `/dashboard` and resolves to the
   right portal for that account.

## Known limits of this work

- No end-to-end browser test exists, so "it works" for the authenticated screens
  rests on types, build and code review.
- The design review is the author's own. No independent council ran (see
  `18_HILLCLIMB_PREP.md`), so no independent score exists and none is claimed.
