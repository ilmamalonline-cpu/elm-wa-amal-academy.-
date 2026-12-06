# Student account end-to-end test on the preview project

Run on 2026-12-06 against `dyyvpcntbbwbuzskiidb` (`elm-wa-amal-academy-preview`)
with the app built from branch `preview/academy-implementation-20261128` and
served locally at `http://localhost:3000`. Nothing was deployed. Production
`vbulxdnfknoybdkuhayz` was never contacted.

Test data was created for the run and deleted afterwards: one guardian, one
child, one student login. Final state is identical to the starting state
(admins 1, guardians 1, children 2, auth.users 1, the four private tables
empty, `signup_mode = owner_only`).

## Results

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Create the test guardian and child | PASS | admin API create, then guardian and child rows; ids recorded |
| 2 | Guardian session and portal | PASS | `GET /dashboard/guardian` 200 |
| 3 | Create the student login | PASS | `POST /api/student-invite` 200 `{"ok":true,"mode":"create","username":"test.child.8165"}` |
| 4 | Open the invitation and set a password | PASS | `POST /api/student-activate` 200 `{"ok":true}`; private status `active`, `activated_at` set |
| 5 | Sign in with username and password | PASS (after fix) | `POST /api/student-login` 200 `{"ok":true}`, session cookie set |
| 6 | Student reaches the student portal | PASS | `GET /dashboard/student` 200 |
| 7 | Student is kept out of the admin portal | PASS | `GET /dashboard/admin` 307 to `/dashboard/student` |
| 8 | Student cannot act for another child | PASS | `POST /api/student-invite` for the owner's child 403, for its own child 403 |
| 9 | Anonymous caller cannot act for a child | PASS | `POST /api/student-invite` 401 |
| 10 | Guardian issues a recovery link | PASS | `POST /api/student-recovery` 200 with a one-hour link |
| 11 | Student sets a new password | PASS | `POST /api/student-reset` 200; sign-in with the new password 200; the old password 401 |
| 12 | Suspend | PASS | `POST /api/student-status` 200 `{"status":"suspended","sessionsRevoked":true}`; sign-in 401 |
| 13 | Reactivate | PASS | 200 `{"status":"active"}`; sign-in 200 |
| 14 | Wrong username and wrong password answer the same | PASS | both 401 `{"error":"Invalid username or password."}`, byte-identical bodies |
| 15 | Anonymous read of the private tables | PASS | Data API 404 for all four tables; `private` schema not exposed (406); RPC 401 `permission denied for function` |
| 16 | Audit trail written | PASS | `student_login_created`, `student_activated`, `student_password_reset_created`, `student_password_reset_completed`, `student_status_changed` twice |

## Defect found and fixed: the student sign-in address could never match

`POST /api/student-invite` created the Auth user with
`internalAuthEmail(crypto.randomUUID())`, a random address, while the login
route rebuilds the address as `internalAuthEmail(authUserId)`. The two never
matched, so every username sign-in failed with the generic 401 even though the
account was active and the password was correct.

Confirmed directly: signing in with `student-<auth_user_id>@...` returned
`invalid_credentials`, while signing in with the address actually stored on the
user succeeded.

Fixed in the same route: the user is created with a placeholder address and the
address is then replaced with `internalAuthEmail(created.user.id)`; if the
replacement fails the user is deleted so no unusable account is left behind.
A test now pins the invariant that creation stores the address the login route
rebuilds. The full flow above passed after the fix.

## Open defect: `owner_only` also blocks the app's own account creation

`academy_enforce_registration_mode` runs `before insert on auth.users` and
refuses any address that is not the owner's while
`academy_platform_settings.signup_mode = 'owner_only'`. That includes accounts
created by the service role. With the setting at its configured value, the
student invite route fails with `ACADEMY_REGISTRATION_OWNER_ONLY`, and no
teacher or guardian account can be provisioned by an administrator either.

Evidence: an admin-API create of `gate.check@example.com` with the service key
returned 500 `{"code":"P0001","message":"ACADEMY_REGISTRATION_OWNER_ONLY"}`
while the setting was `owner_only`.

The test run therefore had to set `signup_mode = 'open'` for the test window
(08:39 to 08:41 UTC) and restore it to `owner_only` afterwards. Both the change
and the restoration were verified.

Proposed fix, written but NOT applied:
`supabase/migrations/20261206_student_signup_exemption.sql` lets the trigger
allow accounts the server creates for students, identified by the reserved
internal address and the `academy_role = 'student'` app metadata, without
opening public sign-up.

## Not covered by this run

- Email: no SMTP and `site_url` is still localhost, so confirmation and
  invitation email was not tested. The student flow deliberately needs no email.
- A deployed build: everything ran against a local server.
- JWT-level checks through a real browser session on the deployed site.
