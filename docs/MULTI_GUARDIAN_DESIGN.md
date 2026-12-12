# Design: one child, more than one guardian

The brief allows a child to be linked to more than one guardian later. Today the
schema cannot express it: `academy_children` carries a single `guardian_id`, and
every guardian policy is written as `guardian_id = auth.uid()`. This note is the
design and the migration path. Nothing here is applied.

## The shape

A link table, and the existing column kept as the primary link.

```sql
create table public.academy_guardian_links (
  child_id   uuid not null references public.academy_children(id) on delete cascade,
  guardian_id uuid not null references public.academy_guardians(id) on delete cascade,
  role       text not null default 'parent' check (role in ('parent', 'relative', 'tutor')),
  status     text not null default 'active' check (status in ('active', 'revoked')),
  created_by uuid,
  created_at timestamptz not null default now(),
  primary key (child_id, guardian_id)
);
```

`academy_children.guardian_id` stays. It is the guardian who created the child
and remains the fallback owner for every existing row and every existing policy,
so nothing breaks on day one. The link table becomes the source of truth for
access, and the column is kept in step by a trigger on insert so new children
always have a link.

## Migration path

1. Create the link table and backfill one row per existing child from
   `academy_children.guardian_id`, role `parent`, status `active`. On the preview
   project that is two rows today.
2. Add the policies on the link table: a guardian reads links where it is the
   guardian, and an admin reads and writes all of them. A guardian may not grant
   access to a child it does not itself hold, which the with-check enforces.
3. Rewrite the child-facing policies to ask the link table instead of the
   column: `exists (select 1 from academy_guardian_links l where l.child_id =
   academy_children.id and l.guardian_id = auth.uid() and l.status = 'active')`.
   The same rewrite applies to `academy_learning_plans` and
   `academy_practice_entries`, which repeat the `guardian_id = auth.uid()` test
   today.
4. Only after 3 is verified, decide whether `academy_children.guardian_id`
   becomes nullable or stays required. Staying required is the safer end state
   and needs no further change.

Step 3 is the risky one: it changes the policies that protect child data, so it
must be proven with the JWT-level method in `docs/RLS_PROOF_2026-12-06.md`,
including a second guardian account, before it goes anywhere near production.

## Code that has to change with it

- `lib/academy/child-access.ts` selects the child through the caller's own
  session and relies on RLS. Once policies read the link table, it needs no
  change, which is the reason to do the policy work rather than adding a
  bypass.
- `lib/academy/student-invite.ts` and `student-recovery.ts` take
  `hasLinkedGuardian` from `child.guardian_id`. That should become "has at least
  one active link", otherwise a child whose only active link is a second
  guardian would be treated as unlinked.
- `components/dashboard/GuardianWorkspace.tsx` lists children by
  `guardian_id = user.id` and inserts with that column. Listing has to read the
  link table; creating still writes the column and lets the trigger add the
  link.
- `components/dashboard/AdminWorkspace.tsx` shows a child's guardian; it should
  show the list of links instead.

## Decisions this design leaves open

- Whether a second guardian needs the first guardian's consent, or an admin
  grants it. The design supports either; the policy above lets a guardian link
  only children it already holds, so the second link has to come from an admin
  until a consent flow exists.
- What a revoked link means for the audit trail. `private.account_audit_log`
  already records student account actions; link changes should go there too.
- Whether a child can have a tutor link that grants lesson visibility without
  the family data. That is a later role, not a schema change.
