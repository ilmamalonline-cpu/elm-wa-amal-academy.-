# Deliverable 19 — Tracking and analytics implementation report

## Status: not implemented, by decision, and here is the exact reason

Nothing was added to the platform to measure traffic, funnels or campaigns. That
is a deliberate outcome, not an omission:

1. There is no analytics destination. The academy has no account with any
   provider, and this task may not create or pay for one.
2. Adding a third-party tag before the owner has chosen one would put a vendor
   into the page and into the privacy story of a product used by children.
3. The brief's own rule applies: obtain appropriate consent for analytics and
   marketing tracking. There is no consent mechanism in the product today.

So this report specifies the work instead of pretending it is done.

## What the product can support today

- Every page is server-rendered by Next.js, so a page view can be counted
  server-side without shipping a tag to the browser.
- The only public surface is five pages (`/`, `/register`, `/login`,
  `/student-login`, `/not-found`); everything else is behind a session.
- Registration already collects a consent checkbox for family data
  (`CONSENT_VERSION`), which is not the same thing as analytics consent and
  should not be stretched to cover it.

## Option A — self-hosted, no third party (recommended)

- One table, append-only: `id`, `occurred_at`, `event`, `anonymous_id`
  (first-party cookie, rotated every 90 days), `path`, `utm_source`,
  `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, and nothing else.
- A route handler `POST /api/events` that accepts a fixed allow-list of event
  names and drops anything else; a `GET`-free surface.
- Server-side insert on page render for `page_view`; client-side beacons for the
  five interaction events in deliverable 17.
- No IP address, no user id, no email, no child data. A signed-in event carries
  only the portal name, never the account.
- Retention: 13 months, then a scheduled delete.
- Cost: one migration, one route, one view. Roughly a day.

## Option B — a hosted provider

Only if the owner wants dashboards without building them. Then the decision to
make first is data residency and whether the provider may see children's
traffic. For a Gulf audience, that is a question for the owner, not for the
engineer.

## What must not happen

- A tag that fires on `/dashboard/*` and sends page titles: those titles carry
  the portal name and the page is behind a session.
- Sending email addresses or child names as event properties.
- Measuring "engagement" as time on page in a product whose sessions happen in
  Zoom.

## The events, exactly

| Event | Properties | Fires |
| --- | --- | --- |
| `page_view` | path, referrer (host only), utm_* | server render of a public page |
| `cta_click` | cta id | hero primary, header primary, "I already have an account", login link |
| `signup_submit` | none | `/register` submit |
| `signup_result` | `success` or a fixed error code | `/register` response |
| `child_added` | none | guardian workspace, after insert |
| `goal_saved` | none | guardian workspace, after upsert |
| `session_outcome` | subject | teacher workspace, after save |

## Decisions needed from the owner

1. Self-hosted table (recommended) or a hosted provider?
2. Is a first-party anonymous cookie acceptable to him, given the audience?
3. Where should the aggregate numbers be read — the admin portal, or an export?
