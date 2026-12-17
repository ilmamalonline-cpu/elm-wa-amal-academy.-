# Deliverable 21 — Outstanding issues

## Needs the owner before anything else

| # | Issue | What is needed | Risk if ignored |
| --- | --- | --- | --- |
| O1 | A student login can insert itself into `academy_guardians` and then create children through the Data API | **Approved by the owner on 2026-12-17; not applied yet.** Blocked on access, not on consent: all three stored Supabase access tokens return `401 Invalid access token`, and the project's database answers on no pooler region (`tenant/user not found`), which points to a paused project. A fresh access token (or dashboard access) unblocks it in one step | A privilege-escalation path that a student could reach with a browser console. Small today (one family), permanent once real families onboard |
| O2 | No SMTP sender | A sending domain or provider account | No confirmation mail, no guardian password reset, no email-based invitations |
| O3 | No contact channel on the site | Which channel, and who answers it | Every visitor who is not ready to register is lost silently |
| O4 | No pricing statement | The academy's actual fee model, or an explicit "on request" | A parent assumes the worst and leaves |

## Needs engineering (no decision required)

| # | Issue | Where it is tracked |
| --- | --- | --- |
| O5 | Rate limiting is per server instance, not global | P2-2 |
| O6 | No audit trail for admin actions | P2-3 |
| O7 | CI workflow is written but has never run: it needs the branch pushed | P2-5 |
| O8 | No analytics or UTM handling | Deliverable 19, blocked on O-decisions |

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
