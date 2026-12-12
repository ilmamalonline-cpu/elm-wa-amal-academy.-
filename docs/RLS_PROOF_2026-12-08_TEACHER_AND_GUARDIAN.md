# RLS proof, second round: a positive teacher path and a pure guardian path

Run on 2026-12-08 against the live preview database `dyyvpcntbbwbuzskiidb`.
This closes the two gaps the 2026-12-06 proof left open: teacher isolation was
proven only in the negative direction, and the guardian result could not be
separated from the admin-read policies because the only guardian was also the
owner and the only admin.

Approved scope for this run: the schema parity migration, and test rows and
test Auth users created for the proof. No platform setting, no auth setting and
no configuration was changed. `signup_mode` stayed `owner_only` and the owner
email was unchanged throughout; both were re-read at the end.

## 1. The schema parity migration

`supabase/migrations/20261207_repo_schema_parity.sql` was applied to the
preview project through the management API, and recorded in
`supabase_migrations.schema_migrations` as `20261208143600`.

The result was a pure no-op, which is what the file is designed to be on a
database that already has the objects. Evidence: a fingerprint of every table,
policy, function and trigger in `public`, `private` and `auth` was taken before
and after the run (kind, name, and md5 of the definition for policies, functions
and triggers).

| Measure | Before | After |
| --- | --- | --- |
| objects in the fingerprint (15 tables, 30 policies, 212 functions, 9 triggers) | 266 | 266 |
| added | - | 0 |
| removed | - | 0 |
| definition changed | - | 0 |

Static parity check against the repository after the run:

| Object type | Live | Has a definition in repo SQL |
| --- | --- | --- |
| tables in `public` and `private` | 15 | 15 |
| policies in `public` | 30 | 30 |
| `academy_*` functions | 24 | 23 before this run, 24 after |

The one function that was still live-only was `academy_guardians_immutable_id`,
the trigger function behind `academy_guardians_id_guard` on
`public.academy_guardians`. Neither the function nor the trigger existed
anywhere in the repository, so a database rebuilt from repo SQL alone would have
had the table and its policies but not the id-immutability guard. The function
and the trigger were added to the same migration file, guarded so that applying
it again is a no-op. They already existed in the live project with an identical
definition, so applying the amended file changed nothing there; the fingerprint
was re-taken afterwards and stayed identical.

## 2. Test accounts

The registration gate is `academy_enforce_registration_mode` on `auth.users`. In
`owner_only` mode it refuses every address except the owner's, and the only
other address it accepts is one that was reserved beforehand in
`private.student_signup_allowlist` with the `@students.elmwaamal.invalid`
suffix. Reserving needs the service role, so the public sign-up form cannot use
it. The test accounts were created through that reservation, one address at a
time, which is data and not a configuration change. The reservations were
consumed by the inserts and the allow-list was empty again afterwards, which
also confirms the trigger consumes a reservation exactly once.

Three Auth users were created with the admin API, no password set, email
confirmed:

| Account | Auth user id | Role |
| --- | --- | --- |
| test guardian, ordinary (not the owner, not an admin) | a4dacaf0-587e-4a17-a760-beeac61bcf38 | guardian |
| test teacher A, active | 758f727f-4e93-4719-a683-7d8e93194f3d | teacher |
| test teacher B, active | 383509ec-3a1b-4517-951d-153eb9478fd5 | teacher |

Test rows: a guardian row and one child (with one learning plan and one
practice entry) under the test guardian; a teacher row for each teacher; an
active assignment from teacher A to child `52f449eb` (حمزة) and from teacher B to
child `6b0db425`; one scheduled lesson for each pair, plus one already-finished
lesson for each pair so an outcome could be recorded.

## 3. The proof

Method, unchanged from the first round: inside a transaction, `set local role
authenticated` and set `request.jwt.claims` to the subject's id, then run the
query and roll back. That is what PostgREST does for a real request, so
`auth.uid()` and every policy evaluate exactly as they would for that user.

### Teacher A, active, assigned to child `52f449eb`

| Query | Result |
| --- | --- |
| lessons visible | 1 |
| lessons for its own child `52f449eb` | 1 |
| lessons for the other child `6b0db425` | 0 |
| the row it sees | `quran`, child `52f449eb`, `scheduled` |
| own assignments visible | 1 |
| teacher rows visible | 1 (itself) |
| children, guardians, plans, practice entries visible | 0, 0, 0, 0 |
| `academy_teacher_roster()` | one row: child `52f449eb`, حمزة, 1 scheduled lesson |
| record an outcome on its own finished lesson | 1 row updated |
| record an outcome on teacher B's finished lesson | 0 rows updated |
| change teacher B's assignment | 0 rows updated |
| insert a lesson for child `6b0db425`, which it is not assigned to | refused, `23514 active teacher assignment required` |

### Teacher B, active, assigned to child `6b0db425`

| Query | Result |
| --- | --- |
| lessons visible | 1 |
| lessons for its own child `6b0db425` | 1 |
| lessons for the other child `52f449eb` | 0 |
| the row it sees | `tajweed`, child `6b0db425`, `scheduled` |
| children, guardians visible | 0, 0 |

### Guardian B, ordinary, one child of its own

| Query | Result |
| --- | --- |
| children visible | 1 |
| its own child | 1 |
| the owner's children | 0 |
| guardian rows visible | 1 (itself) |
| the owner's guardian row | 0 |
| learning plans visible | 1 (its own child's) |
| practice entries visible | 1 (its own child's) |
| lessons, assignments, teachers visible | 0, 0, 0 |
| rename its own child | 1 row updated |
| rename the owner's guardian row | 0 rows updated |
| insert a child under the owner | refused, `42501 new row violates row-level security policy` |
| insert a lesson for a pair that does have an active assignment | refused, `42501 new row violates row-level security policy` |

The last two refusals matter because they are RLS refusals and not
trigger refusals: the row passed the business-rule triggers and was then
stopped by the policy.

## 4. What is proven now

Proven positively, with a real account and real rows in each direction:

- an active, assigned teacher sees its own assigned lessons and nothing of
  another teacher's or another child's;
- an active, assigned teacher can record an outcome on its own finished lesson
  and cannot touch another teacher's lesson or assignment;
- a teacher cannot insert a lesson for a child it is not assigned to;
- an ordinary guardian, with no admin row, sees only its own child, its own
  guardian row, its own learning plan and its own practice entry, and none of
  another family's;
- an ordinary guardian can write to its own child and cannot write to another
  family's rows.

Proven negatively (attempt refused, as before): an unrelated subject and an
anonymous caller see nothing, and a guardian cannot insert a lesson.

Still not proven:

- a real student session reading `public` tables. A student holds no guardian
  row and no teacher row, so under these policies it evaluates like the stranger
  uuid in the first round. That is tested by proxy, not with a student session.
- the multi-guardian design. It is deferred, and nothing here depends on it.

One behaviour worth knowing, found while testing: a teacher recording an outcome
on a lesson that has not ended yet is refused by
`academy_teacher_outcome_only` with `session outcomes may only be recorded after
the session ends`. That is a business rule, not a policy, and it is correct.

## 5. Cleanup

All test rows were deleted and all three Auth users were deleted through the
admin API. Counts read from the live database:

| | before | during | after |
| --- | --- | --- | --- |
| `auth.users` | 1 | 4 | 1 |
| `academy_admins` | 1 | 1 | 1 |
| `academy_guardians` | 1 | 2 | 1 |
| `academy_children` | 2 | 3 | 2 |
| `academy_teachers` | 0 | 2 | 0 |
| `academy_teacher_assignments` | 0 | 2 | 0 |
| `academy_individual_lessons` | 0 | 4 | 0 |
| `academy_learning_plans` | 1 | 2 | 1 |
| `academy_practice_entries` | 1 | 2 | 1 |
| `private.student_signup_allowlist` | 0 | 3, then 0 | 0 |
| `private.account_audit_log` | 0 | 0 | 0 |

After cleanup: `auth.users` holds one row, the owner's
`abdelrahmanbakri113@gmail.com`; `signup_mode` is `owner_only`; the owner email
is unchanged; every private table is empty; and the object fingerprint is
identical to the one taken before the migration was applied.
