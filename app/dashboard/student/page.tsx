import type { Metadata } from 'next'
import { getLocale } from '@/lib/i18n/server'
import { getPortalRole } from '@/lib/auth/getPortal'
import { PortalShell } from '@/components/dashboard/PortalShell'

export const metadata: Metadata = {
  title: 'حساب الطالب',
  robots: { index: false, follow: false },
}

export default async function StudentDashboard() {
  const [{ role }, locale] = await Promise.all([getPortalRole(), getLocale()])
  const ar = locale === 'ar'

  return <PortalShell role="student" primaryRole={role} locale={locale}>
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="card p-7 sm:p-9">
        <p className="badge-gold">{ar ? 'حساب الطالب' : 'Student account'}</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-sidr-900">{ar ? 'أهلًا بك' : 'Welcome'}</h1>
        <p className="mt-3 leading-7 text-ink-soft">{ar ? 'حسابك مفعّل ومسجّل الدخول الآن.' : 'Your account is active and you are signed in.'}</p>
      </div>
      <div className="card p-7 sm:p-9">
        <h2 className="font-display text-lg font-bold text-sidr-900">{ar ? 'ما تجده هنا' : 'What you find here'}</h2>
        <ul className="mt-3 space-y-2 leading-7 text-ink-soft">
          <li>{ar ? 'مواد القرآن والتجويد ونور البيان لا تُخزَّن على المنصة؛ يشاركها معلمك خارجها.' : 'Quran, Tajweed and Nur al-Bayan materials are not stored on the platform; your teacher shares them elsewhere.'}</li>
          <li>{ar ? 'تفاصيل حلقات Zoom يرسلها المعلم خارج المنصة أيضًا.' : 'Zoom session details are also sent by your teacher outside the platform.'}</li>
          <li>{ar ? 'لتغيير كلمة المرور أو إيقاف الحساب، تواصل مع وليّ أمرك أو إدارة الأكاديمية.' : 'To change your password or stop using the account, ask your guardian or the academy administration.'}</li>
        </ul>
      </div>
    </div>
  </PortalShell>
}
