import { redirect } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { OWNER_EMAIL } from '@/lib/academy/domain'
import { isStudentAuthEmail } from '@/lib/academy/student-auth'

export type PortalRole = 'admin' | 'teacher' | 'guardian' | 'student'

export async function getPortalRole(): Promise<{ role: PortalRole; user: User }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Student logins use a reserved internal address and have no guardian or
  // teacher profile, so they are routed before any portal lookup.
  if (isStudentAuthEmail(user.email)) return { role: 'student', user }

  const adminResult = await supabase.from('academy_admins').select('id').eq('id', user.id).maybeSingle()
  if (adminResult.error) throw new Error('Unable to resolve academy administrator access.')
  let admin = adminResult.data

  // Existing owners may already have a guardian profile and therefore never see
  // the profile-completion screen. RLS independently checks the verified owner
  // identity before permitting this idempotent insert.
  if (!admin && user.email_confirmed_at && user.email?.trim().toLowerCase() === OWNER_EMAIL) {
    const { error: bootstrapError } = await supabase.from('academy_admins').upsert(
      { id: user.id },
      { onConflict: 'id', ignoreDuplicates: true },
    )
    if (bootstrapError) throw new Error('Unable to initialize owner administrator access.')
    // Success means the row was inserted or already existed. A repeated GET in
    // the same render can otherwise reuse the pre-insert empty response.
    admin = { id: user.id }
  }
  if (admin) return { role: 'admin', user }

  const { data: teacher, error: teacherError } = await supabase.from('academy_teachers').select('id').eq('id', user.id).eq('status', 'active').maybeSingle()
  if (teacherError) throw new Error('Unable to resolve academy teacher access.')
  return { role: teacher ? 'teacher' : 'guardian', user }
}
