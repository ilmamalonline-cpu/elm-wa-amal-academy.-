import { getLocale } from '@/lib/i18n/server'

// Shown while a portal's Server Component resolves the session and the role.
// Without it the browser waits on a blank page after a dashboard navigation.
export default async function DashboardLoading() {
  const locale = await getLocale()
  const ar = locale === 'ar'
  return (
    <div className="min-h-screen bg-parchment" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{ar ? 'جارٍ تحميل مساحتك…' : 'Loading your workspace…'}</span>
      <div className="border-b border-mist-dark bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="skeleton h-10 w-10 rounded-xl" />
          <div className="space-y-2"><div className="skeleton h-4 w-40" /><div className="skeleton h-3 w-24" /></div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="skeleton h-9 w-64" />
        <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]"><div className="skeleton h-72" /><div className="skeleton h-72" /></div>
      </div>
    </div>
  )
}
