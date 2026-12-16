# B. Current state report

One page per lens, all measured on 2026-12-16. Where the brief asks for a
social-media status: that half is a separate workstream, no academy social
account was accessed by this task, and this document makes no claim about it.

## Technical

Builds clean (`next build`, 22 routes), types clean (`tsc --noEmit`), lint clean
(`eslint .`), tests 58/59 with one stale assertion (fixed here). Supabase schema
is reproducible from the repository since the 2026-12-08 parity migration.
Middleware does an auth round-trip on every request. No error or loading
boundaries, no SEO surface, no CI.

## Functional

| Area | State |
| --- | --- |
| Guardian sign-up, profile, children, goals, practice minutes | Works (RLS-proven 2026-12-06) |
| Guardian password reset | **Missing** — blocked by the absent SMTP sender |
| Student login lifecycle | Works end-to-end on the preview project (2026-12-06) |
| Teacher invite, accept, roster, outcome entry | Works; isolation proven 2026-12-08 |
| Admin: invitations, assignments, scheduling, student logins | Works |
| Sessions and outcomes visible to the guardian | Works |
| Programme/course catalogue, pricing, payments, homework, attendance, assessment, AI layer | **Do not exist** and were never in scope for this platform |
| Email of any kind | **Does not work** (no SMTP) |
| Analytics / conversion measurement | **None** — no tag, no event, no UTM handling |

## Design

A real token layer and a coherent palette, already applied consistently. The
public homepage is the strongest page; the portals are denser and less finished.
The mobile header is broken at 390 px. Error, loading and empty states are
inconsistent: empty states exist and are written in both languages (good),
loading states are one grey sentence, error states are hand-rolled per form.

## Content and trust

The homepage makes two claims that are no longer true or never were ("no child
logins", "payments are simulated"). Three subjects are taught but never
described. There is no contact channel on the site. The academy's own WhatsApp
number exists but does not appear anywhere in the platform.

## Operational

Single deployment on Vercel, preview environment pointed at the preview
Supabase project. Production Supabase project is paused. Public signup is
`owner_only`. No monitoring, no uptime check, no backup schedule documented.

## What this means for the roadmap

The platform is not a broken product that needs rebuilding; it is a careful
product with an unfinished public face and a few sharp edges. The highest-value
work is therefore: close the one real security hole (needs the owner), tell the
truth on the public page, make failures and waits visible, and give a visitor
something to do that is not "register blind". Feature build-out (homework,
attendance, payments) is a product decision for the owner, not something to
invent here.
