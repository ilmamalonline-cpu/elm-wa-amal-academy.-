# Deliverable 17 — Website-to-social growth funnel

The honest starting point: **the funnel has one working stage and one missing
one.** A visitor can land on the homepage and create a guardian account. Between
"landed" and "created an account" there is nothing — no programme detail, no
answer to a question, no way to ask one. And before "landed" there is no
measurement at all, so nothing downstream can be attributed.

No social account was accessed by this task, and no social numbers are claimed
anywhere in this document.

## The funnel as it exists today

| Stage | State | Evidence |
| --- | --- | --- |
| Social discovery | Owned by the parallel brand/social workstream | not assessed here |
| Content engagement | Same | — |
| Academy website | Works: one page, bilingual, phone-ready | `/`, screenshots in `evidence/` |
| Programme discovery | **Missing** — three subjects were not described anywhere before this branch | fixed on the landing page (subjects section) |
| Value/trust evaluation | Weak: no teachers, no process detail, no contact | `02_UX_UI_AUDIT.md` §1 |
| Registration | Works: guardian sign-up with consent, owner-only in preview | `/register` |
| Email confirmation | **Broken without SMTP** | `docs/EMAIL_AND_LINKS_SETUP.md` |
| Onboarding (child profiles) | Works: guardian completes profile, adds children | `/dashboard/guardian` |
| Learning experience | Outside the platform by design (Zoom) | README, portal copy |
| Measurement | **None** | no tag, no event, no UTM handling |

## Where the funnel leaks, in order of size

1. **Registration → activation.** With no SMTP, a guardian who registers on
   preview never receives a confirmation mail. This is a hard stop, not a
   conversion problem.
2. **Landing → registration.** One CTA and no information. A parent who is not
   ready to hand over an email has nothing to do.
3. **Discovery → landing.** With no analytics, nobody can tell which channel
   produced a registration, so no channel can be judged or improved.

## The funnel, designed (what the platform should support)

```
Social post / reel
  → landing page with UTM in the URL            [needs analytics: deliverable 19]
  → subjects + how it works + one trust element  [subjects: done; trust: needs owner content]
  → either "create account" or "ask a question"  [second path: needs an owner-approved channel]
  → registration (guardian)                      [works]
  → email confirmation                           [blocked on SMTP]
  → add a child + weekly goal                    [works]
  → first session scheduled by admin             [works, manual]
  → session outcome visible to the guardian      [works]
  → re-engagement (next goal, next session)      [not implemented]
```

## Instrumentation the funnel needs before any growth spend

| Stage | Event | Where it would fire |
| --- | --- | --- |
| Arrival | `page_view` with `utm_source/medium/campaign/content/term` | landing page |
| Intent | `cta_click` with the CTA id (`hero_primary`, `header_primary`, `login`) | landing page |
| Sign-up start | `signup_submit` | `/register` |
| Sign-up outcome | `signup_success` / `signup_error` with the error code, never the email | `/register` |
| Activation | `email_confirmed` | `/auth/callback` |
| Onboarding | `child_added`, `goal_saved` | guardian workspace |
| Learning | `session_scheduled`, `outcome_recorded` | admin / teacher workspaces |
| Return | `dashboard_view` per portal | each portal |

Deliverable 19 explains why none of these is implemented yet, and what the
owner has to decide first.

## What would make this measurable with no new dependency

A single `academy_events` table (append-only, no personal data: an anonymous
first-party id in a cookie, the event name, the UTM fields, a timestamp), a
`/api/events` route that validates and inserts, and a view for counting. That
is roughly a day of work plus a privacy decision — not a platform to buy.
