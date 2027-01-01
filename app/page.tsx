import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { getLocale } from '@/lib/i18n/server'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { SoundWaveMark } from '@/components/ui/SoundWaveMark'
import { ACADEMY_WHATSAPP_DISPLAY, ACADEMY_WHATSAPP_TEL, ACADEMY_WHATSAPP_URL } from '@/lib/academy/contact'
import { resolveMarket, type Market } from '@/lib/academy/pricing'
import { PriceSwitcher } from '@/components/pricing/PriceSwitcher'

// Set here, not in the root layout: a layout value is inherited by every page
// and would declare each of them a duplicate of the home page.
export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage({ searchParams }: { searchParams: Promise<{ market?: string }> }) {
  const locale = await getLocale()
  const ar = locale === 'ar'

  // Which price to show first. A ?market=eg|gulf link wins (useful for campaigns
  // and for checking both states); otherwise the Vercel country header decides,
  // and Egypt is the only country that gets the EGP price by default.
  const { market: marketParam } = await searchParams
  const country = (await headers()).get('x-vercel-ip-country') ?? ''
  const defaultMarket: Market = resolveMarket(marketParam, country)
  const features = ar
    ? [
        ['وليّ الأمر يدير الحساب', 'حساب واحد لوليّ الأمر لإدارة ملفات أطفاله ومتابعة مواعيدهم. حساب الطالب اختياري، ولا يُنشئه الطفل بنفسه.'],
        ['متابعة واضحة وآمنة', 'خطط متابعة عامة، ومواعيد الجلسات ونتائجها، مع حماية بيانات الأسرة بصلاحيات منفصلة.'],
        ['المواد داخل Zoom', 'القرآن والتجويد ونور البيان يظلّ محتواها داخل جلسات Zoom؛ المنصة لا تستورد الدروس أو تخزنها.'],
      ]
    : [
        ['One guardian account', 'A single guardian account manages child profiles and follows their sessions. A student login is optional and is never created by the child.'],
        ['Clear, private follow-up', 'General learning goals, session schedules and outcomes, protected by family-level access controls.'],
        ['Materials stay in Zoom', 'Quran, Tajweed and Nur al-Bayan material stays in Zoom; the platform does not import or store lessons.'],
      ]
  const subjects: Array<[string, string, boolean]> = ar
    ? [
        ['التجويد', 'برنامجنا الرئيسي: أحكام التلاوة ومخارج الحروف، مع تصحيح فردي داخل الجلسة.', true],
        ['القرآن الكريم', 'حفظ وتلاوة ومراجعة، بخطة أسبوعية يتفق عليها وليّ الأمر مع المعلم.', false],
        ['نور البيان', 'تأسيس القراءة الصحيحة للحروف والكلمات قبل الانتقال إلى التلاوة.', false],
      ]
    : [
        ['Tajweed', 'Our main programme: recitation rules and articulation points, corrected one to one in the session.', true],
        ['Quran', 'Memorisation, recitation and revision on a weekly plan the guardian agrees with the teacher.', false],
        ['Nur al-Bayan', 'Building correct letter and word reading before moving on to recitation.', false],
      ]
  return (
    <main className="min-h-screen bg-parchment">
      <a href="#main" className="skip-link">{ar ? 'انتقل إلى المحتوى' : 'Skip to content'}</a>
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8 sm:py-5">
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="shrink-0 rounded-xl bg-sidr-50 p-2 text-sidr-700"><SoundWaveMark className="h-7 w-7 sm:h-8 sm:w-8" /></span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap font-display text-lg font-bold leading-tight text-sidr-900 sm:text-xl">{ar ? 'أكاديمية علم وعمل' : 'Elm wa Amal Academy'}</span>
            <span className="hidden text-xs text-ink-soft sm:block">{ar ? 'لتعليم القرآن الكريم' : 'Quran learning academy'}</span>
          </span>
        </Link>
        <nav aria-label={ar ? 'أقسام الصفحة' : 'Page sections'} className="hidden items-center gap-6 text-sm font-semibold text-sidr-700 lg:flex">
          <a href="#subjects" className="hover:text-sidr-900">{ar ? 'المواد' : 'Subjects'}</a>
          <a href="#pricing" className="hover:text-sidr-900">{ar ? 'الأسعار' : 'Pricing'}</a>
          <a href="#how" className="hover:text-sidr-900">{ar ? 'كيف تبدأ' : 'How it starts'}</a>
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LanguageToggle locale={locale} />
          <Link href="/login" className="hidden text-sm font-semibold text-sidr-700 sm:inline">{ar ? 'دخول' : 'Sign in'}</Link>
          <Link href="/register" className="btn-primary whitespace-nowrap px-3 py-2 text-xs sm:px-6 sm:py-3 sm:text-sm">
            <span className="sm:hidden">{ar ? 'ابدأ' : 'Start'}</span>
            <span className="hidden sm:inline">{ar ? 'إنشاء حساب وليّ أمر' : 'Create guardian account'}</span>
          </Link>
        </div>
      </header>

      <section id="main" className="relative overflow-hidden border-y border-gold-300 bg-white">
        <div className="pointer-events-none absolute -end-20 -top-28 h-80 w-80 rounded-full border-[32px] border-gold-100 sm:-end-8 sm:-top-40 sm:h-[34rem] sm:w-[34rem]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <span className="badge-gold">{ar ? 'أكاديمية شاملة لتعليم القرآن الكريم' : 'A full academy for Quran learning'}</span>
            <h1 className="mt-6 max-w-3xl font-display text-3xl font-bold leading-tight text-sidr-900 sm:text-5xl">{ar ? 'أكاديمية علم وعمل لتعليم القرآن الكريم' : 'Elm wa Amal Academy — Quran learning'}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-ink-soft">{ar ? 'أكاديمية شاملة، والتجويد برنامجها الرئيسي. مساحة آمنة لوليّ الأمر لتنظيم ملفات أطفاله ومواعيدهم ومتابعتهم مع المعلم، وتفاصيل الدرس ومواده تظلّ بين المعلم والأسرة داخل Zoom.' : 'A full academy, with Tajweed as its main programme. A secure place for guardians to manage children’s profiles, schedules and progress with the teacher; lesson materials stay between the teacher and family in Zoom.'}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/register" className="btn-primary">{ar ? 'ابدأ بحساب وليّ الأمر' : 'Start with a guardian account'}</Link><Link href="/login" className="btn-secondary">{ar ? 'لديّ حساب بالفعل' : 'I already have an account'}</Link></div>
            <p className="mt-5 text-sm leading-7 text-ink-soft">{ar ? 'عندك سؤال قبل التسجيل؟ ' : 'A question before you register? '}<a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'كلّمنا على واتساب' : 'Message us on WhatsApp'}</a> <span className="whitespace-nowrap"><a href={`tel:${ACADEMY_WHATSAPP_TEL}`} className="font-semibold text-sidr-900 underline decoration-gold-500 underline-offset-4"><bdi dir="ltr">{ACADEMY_WHATSAPP_DISPLAY}</bdi></a></span></p>
            <p className="mt-5 text-sm font-medium text-sidr-700">{ar ? 'حساب وليّ أمر واحد — حساب الطالب اختياري وبإشراف الأسرة — لا تُخزَّن مواد الدروس' : 'One guardian account — student logins are optional and guardian-controlled — no lesson materials stored'}</p>
          </div>
          <div id="how" className="relative rounded-[2rem] border border-gold-300 bg-sidr-900 p-7 text-white shadow-card-hover sm:p-10">
            <div className="absolute end-5 top-5 h-16 w-16 rounded-full border border-gold-500/50" />
            <p className="text-sm font-semibold tracking-wide text-gold-300">{ar ? 'من وليّ الأمر إلى المعلم' : 'From guardian to teacher'}</p>
            <div className="mt-7 space-y-4">
              {(ar ? ['أضف ملفات أبنائك تحت حسابك', 'تابع المواعيد ونتائج الجلسات', 'تواصل مع المعلم عبر القناة المتفق عليها'] : ['Add your children under your account', 'Follow schedules and session outcomes', 'Connect with the teacher through your agreed channel']).map((item, i) => <div key={item} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 font-bold text-sidr-900">{i + 1}</span><span className="leading-6">{item}</span></div>)}
            </div>
            <div className="mt-7 rounded-xl border border-gold-500/50 bg-gold-500/10 p-4 text-sm leading-6 text-gold-100">{ar ? 'المنصة لا تنشئ روابط Zoom ولا تحفظها. يشاركها المعلم خارج المنصة.' : 'The platform does not create or store Zoom links. Teachers share them externally.'}</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-sm font-bold text-gold-700">{ar ? 'مساحة موحّدة' : 'One connected space'}</p><h2 className="mt-2 font-display text-3xl font-bold text-sidr-900">{ar ? 'مصمّمة للعائلة والمعلم' : 'Designed for families and teachers'}</h2></div><span className="hidden h-1 w-24 rounded-full bg-gold-500 sm:block" /></div>
        <div className="grid gap-5 md:grid-cols-3">{features.map(([title, body], i) => <article key={title} className="card relative overflow-hidden p-6 sm:p-7"><span className="absolute end-0 top-0 h-1.5 w-full bg-gradient-to-l from-gold-500 via-gold-300 to-sidr-600" /><span className="badge-gold">0{i + 1}</span><h3 className="mt-5 font-display text-xl font-bold text-sidr-900">{title}</h3><p className="mt-3 leading-7 text-ink-soft">{body}</p></article>)}</div>
      </section>

      <section id="subjects" className="border-y border-mist-dark bg-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-bold text-gold-700">{ar ? 'المواد' : 'Subjects'}</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-sidr-900">{ar ? 'أكاديمية شاملة، والتجويد برنامجها الرئيسي' : 'A full academy, with Tajweed as its main programme'}</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {subjects.map(([title, body, isMain]) => <article key={title} className={`rounded-2xl border bg-parchment p-6 ${isMain ? 'border-gold-500' : 'border-mist-dark'}`}>{isMain && <span className="badge-gold">{ar ? 'البرنامج الرئيسي' : 'Main programme'}</span>}<h3 className={`font-display text-xl font-bold text-sidr-900 ${isMain ? 'mt-3' : ''}`}>{title}</h3><p className="mt-3 leading-7 text-ink-soft">{body}</p></article>)}
          </div>
          <p className="mt-6 text-sm leading-7 text-ink-soft">{ar ? 'المواد والتمارين يشاركها المعلم مع الأسرة خارج المنصة؛ المنصة تنظيم ومتابعة فقط.' : 'Teachers share materials and exercises with the family outside the platform; the platform is for organisation and follow-up only.'}</p>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_.85fr] lg:items-center">
          <div>
            <p className="text-sm font-bold text-gold-700">{ar ? 'الاشتراك' : 'Enrolment'}</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-sidr-900">{ar ? 'سعر واضح حسب بلدك' : 'One clear price for your country'}</h2>
            <p className="mt-4 max-w-xl leading-8 text-ink-soft">
              {ar ? 'اشتراك شهري واحد: ٨ حصص فردية مباشرة مع المعلم داخل Zoom، مدة الحصة ٤٥ إلى ٦٠ دقيقة، ومتابعة المواعيد ونتائج الجلسات من حساب وليّ الأمر. لا رسوم تسجيل ولا التزام طويل.' : 'One monthly subscription: 8 individual live sessions with the teacher in Zoom, 45 to 60 minutes each, with schedules and session outcomes in the guardian account. No registration fee and no long commitment.'}
            </p>
            <p className="mt-4 max-w-xl text-sm leading-7 text-ink-soft">
              {ar ? 'السعر يختلف بحسب البلد لأن تكلفة التدريس تختلف: مصر بالجنيه، والخليج وخارج مصر بالدولار. اختر بلدك في البطاقة.' : 'The price differs by country because teaching costs differ: Egypt in Egyptian pounds, the Gulf and elsewhere in US dollars. Choose your country in the card.'}
            </p>
            <p className="mt-4 text-sm leading-7 text-ink-soft">
              {ar ? 'الدفع يُرتَّب مع الأكاديمية بعد إنشاء الحساب؛ المنصة لا تحصّل مبالغ إلكترونيًا. ' : 'Payment is arranged with the academy after the account is created; the platform does not take payments online. '}
              <a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'اسأل على واتساب' : 'Ask on WhatsApp'}</a>
            </p>
          </div>
          <PriceSwitcher locale={locale} defaultMarket={defaultMarket} whatsappUrl={ACADEMY_WHATSAPP_URL} />
        </div>
      </section>

      <footer className="bg-white px-5 py-7 text-center text-sm text-ink-soft">
        <p>{ar ? 'أكاديمية علم وعمل لتعليم القرآن الكريم' : 'Elm wa Amal Academy — Quran learning'}</p>
        <p className="mt-2">© {new Date().getFullYear()} <span className="mx-1 text-gold-600">·</span><a href={ACADEMY_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'واتساب' : 'WhatsApp'}</a> <a href={`tel:${ACADEMY_WHATSAPP_TEL}`} className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4"><bdi dir="ltr">{ACADEMY_WHATSAPP_DISPLAY}</bdi></a></p>
        <p className="mt-2 space-x-3">
          <Link href="/privacy" className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'سياسة الخصوصية' : 'Privacy policy'}</Link>
          <span className="text-gold-600">·</span>
          <Link href="/terms" className="font-semibold text-sidr-700 underline decoration-gold-500 underline-offset-4">{ar ? 'شروط الاستخدام' : 'Terms of use'}</Link>
        </p>
      </footer>
    </main>
  )
}
