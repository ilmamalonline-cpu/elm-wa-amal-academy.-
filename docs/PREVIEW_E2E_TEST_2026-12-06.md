# Student account end-to-end test on the preview project

Run on 2026-12-06 against `dyyvpcntbbwbuzskiidb` (`elm-wa-amal-academy-preview`)
with the app built from branch `preview/academy-implementation-20261128` and
served locally at `http://localhost:3000`. Nothing was deployed. Production
`vbulxdnfknoybdkuhayz` was never contacted.

Test data was created for the run and deleted afterwards: one guardian, one
child, one student login. Final state is identical to the starting state
(admins 1, guardians 1, children 2, auth.users 1, the four private tables
empty, `signup_mode = owner_only`). The owner approved setting `signup_mode` to
`open` for the window needed to create the throwaway guardian, and it was
restored to `owner_only` with the owner email unchanged.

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

## Defect 2, fixed: `owner_only` also blocked the app's own account creation

`academy_enforce_registration_mode` runs `before insert on auth.users` and
refuses any address that is not the owner's while
`academy_platform_settings.signup_mode = 'owner_only'`. That included accounts
created by the service role, so the student invite route failed with
`ACADEMY_REGISTRATION_OWNER_ONLY` and no teacher or guardian could be
provisioned by an administrator.

Three candidate discriminators were measured on the live project before one
worked. At `BEFORE INSERT` time GoTrue has not yet written `app_metadata` (the
row shows only `provider` and `providers`), has not set `email_confirmed_at`,
and has already generated a bcrypt password hash even when no password was
supplied. So none of those can identify a server-created account.

The fix that works is a reservation: `private.student_signup_allowlist`, plus
`academy_reserve_student_address(text)`, executable by `service_role` only. The
invite route reserves the exact address it is about to create, then creates it;
the trigger consumes the reservation, so each one works once.

`20261206_student_signup_exemption.sql` applied to the preview project on
2026-12-06. Verified with `signup_mode = 'owner_only'` in force:

| Probe | Result |
| --- | --- |
| normal non-owner address, admin API | refused, `ACADEMY_REGISTRATION_OWNER_ONLY` |
| student-shaped address with no reservation | refused, `ACADEMY_REGISTRATION_OWNER_ONLY` |
| reserve, then create the same address | reserve 200, create 200 |
| public sign-up at a student-shaped address | refused, `ACADEMY_REGISTRATION_OWNER_ONLY` |

Then the whole student flow was re-run with the gate at `owner_only`: guardian
portal 200, invite 200, activation 200, username sign-in 200, student portal
200, admin portal 307 to the student portal.

The exemption migration was applied four times while the discriminator was
being found (metadata, empty password, confirmed address, reservation), so
migration history holds four rows for that file, ending with
`20261206085715 20261206_student_signup_exemption_reservation`. The last one is
what the database runs.

Cleanup after the run, verified: admins 1, guardians 1, children 2,
auth.users 1, the four private tables empty, the reservation table empty,
`signup_mode = owner_only` with the owner email unchanged.

## Not covered by this run

- Email: no SMTP and `site_url` is still localhost, so confirmation and
  invitation email was not tested. The student flow deliberately needs no email.
- A deployed build: everything ran against a local server.
- JWT-level checks through a real browser session on the deployed site.
