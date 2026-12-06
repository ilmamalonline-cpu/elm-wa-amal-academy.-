# Email, links and the settings they depend on

Everything the platform sends by email, and every absolute link it builds, is
decided outside the application code: by one environment variable and by the
Supabase Auth settings of the project the build points at. This file lists what
has to be set before email and registration can be tested.

## Application side

| Variable | Where | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | build environment | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build environment | publishable key, browser session |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | student username login, invitation, recovery and suspension routes. Without it those routes answer `not_configured` and fail closed |
| `NEXT_PUBLIC_SITE_URL` | build environment | absolute origin for confirmation callbacks, teacher invitation links, student invitation links and recovery links |
| `NEXT_PUBLIC_ACADEMY_PREVIEW` | build environment | shows the owner-only registration notice in the interface. Display only; the database rule is the enforcement |

`NEXT_PUBLIC_SITE_URL` is read by `lib/academy/site-url.ts`. The resolver takes
the first usable value in this order: `NEXT_PUBLIC_SITE_URL`, then `SITE_URL` on
the server, then the browser origin, then the request origin, and only then
`http://localhost:3000`. Set it to the deployment's own origin, for example
`https://preview.example.com`, with no path and no trailing slash requirement.
An invalid value is ignored rather than used, so a typo falls back to the
browser origin instead of producing broken links.

Links are built this way on purpose: a build that assumes `localhost` produces
confirmation and recovery links that open on the visitor's own machine.

## Supabase side, per project

Set these in Authentication settings for each project, preview and production
separately.

| Setting | Preview | Production | Why |
| --- | --- | --- | --- |
| Site URL | the preview origin | the production origin | Supabase uses it for links it generates itself |
| Redirect URLs | `https://preview.example.com/auth/callback` | `https://<prod>/auth/callback` | confirmation and recovery callbacks are rejected if the host is not listed |
| Confirm email | on | on | a guardian or teacher account must prove the address before use |
| Signup | on for preview testing, owner-only rule enforced in the database | on, owner-only rule enforced in the database | the gate lives in `academy_enforce_registration_mode`, not in a checkbox |
| SMTP | required for any real test | required | the built-in mailer is rate limited to a handful of messages per hour and is not meant for real users |
| JWT expiry | 3600 seconds is fine | 3600 seconds is fine | a suspended account keeps a live access token until it expires |

## What breaks without SMTP

- Guardian registration confirmation: the account exists but cannot be
  confirmed, so the guardian never reaches the dashboard.
- Teacher invitation: the invited teacher cannot confirm the address, and
  acceptance refuses an unconfirmed address on purpose.
- Guardian or admin password reset through Supabase: the email never arrives.
- Student recovery does not use email at all. The guardian or admin creates the
  link in the dashboard and passes it to the student by hand, so that flow can
  be tested without SMTP.

## Test order once a project is confirmed

1. Set `NEXT_PUBLIC_SITE_URL` and the Supabase Site URL and redirect URLs to the
   same origin, then redeploy, so both sides agree on where links point.
2. Add SMTP or accept that only the student link flows can be tested.
3. Register the owner email, confirm it, and check the owner bootstrap creates
   the admin row.
4. Register a second address and confirm the owner-only rule refuses it.
5. Create a child, create a student login, open the invitation link, set the
   password, sign in, then run a guardian-issued recovery.
6. Suspend the student, confirm the sign-in refuses, reactivate.
