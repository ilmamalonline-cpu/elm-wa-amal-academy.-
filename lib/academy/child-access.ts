// Server-only helper: resolves a child and the signed-in caller's relationship
// to it, using the caller's own Supabase client so RLS decides what a guardian
// can see. Route handlers only; never import this from a client component.

import { createClient } from '@/lib/supabase/server'
import type { InviteActor } from './student-invite.ts'

export type ChildRow = { id: string; guardian_id: string; display_name: string; birth_year: number }

export type ChildAccess =
  | { ok: true; user: { id: string }; child: ChildRow; actor: InviteActor }
  | { ok: false; status: 401 | 403; code: 'forbidden' }

export async function authorizeChild(childId: string): Promise<ChildAccess> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, status: 401, code: 'forbidden' }

  const { data: child } = await supabase
    .from('academy_children')
    .select('id,guardian_id,display_name,birth_year')
    .eq('id', childId)
    .maybeSingle<ChildRow>()
  if (!child) return { ok: false, status: 403, code: 'forbidden' }

  const { data: admin } = await supabase.from('academy_admins').select('id').eq('id', user.id).maybeSingle()
  const isGuardian = child.guardian_id === user.id
  if (!isGuardian && !admin) return { ok: false, status: 403, code: 'forbidden' }

  return { ok: true, user: { id: user.id }, child, actor: isGuardian ? 'guardian' : 'admin' }
}
