// Privacy policy and terms of use.
//
// Every statement here is grounded in what the platform actually does:
//   * the tables in supabase/migrations (guardian, child, plans, lessons,
//     practice entries, optional student login),
//   * the hosting: Supabase (database + auth) and Vercel (the site),
//   * the approved price in lib/academy/pricing.ts,
//   * the single public contact channel in lib/academy/contact.ts.
// No claim of compliance with a specific law is made, because none was
// verified for this launch.

export const LEGAL_LAST_UPDATED = '2026-12-28'

export type LegalSection = { heading: string; body: string[] }
export type LegalDocument = { title: string; intro: string; sections: LegalSection[] }

const updatedLabel = { ar: 'آخر تحديث: ٢٨ ديسمبر ٢٠٢٦', en: 'Last updated: 28 December 2026' }

export function legalUpdatedLabel(locale: 'ar' | 'en') {
  return updatedLabel[locale]
}

export const privacy: Record<'ar' | 'en', LegalDocument> = {
  ar: {
    title: 'سياسة الخصوصية',
    intro:
      'توضّح هذه الصفحة أي بيانات تجمعها أكاديمية علم وعمل، ولماذا، ومن يراها، وكيف يمكن لوليّ الأمر تعديلها أو حذفها. الحساب على المنصة حساب وليّ أمر، والأطفال لا ينشئون حسابات ولا يسجّلون الدخول بأنفسهم.',
    sections: [
      {
        heading: 'البيانات التي نجمعها',
        body: [
          'بيانات وليّ الأمر: الاسم، البريد الإلكتروني، كلمة المرور (محفوظة مشفّرة عند مزوّد المصادقة ولا نراها)، اللغة المختارة، وتاريخ الموافقة على هذه السياسة وإصدارها.',
          'بيانات الطفل التي يُدخلها وليّ الأمر: اسم الطفل كما يختاره، وسنة الميلاد. لا نطلب صورًا ولا أرقام هوية ولا عنوانًا.',
          'بيانات المتابعة: أهداف المتابعة الأسبوعية، مواعيد الجلسات ونتائجها، وملاحظات المتابعة التي يكتبها المعلم.',
          'بيانات اختيارية: اسم مستخدم حساب الطالب، ولا يُنشأ إلا بموافقة وليّ الأمر.',
          'لا نجمع بيانات دفع داخل المنصة، ولا محتوى الدروس أو المواد التعليمية: القرآن والتجويد ونور البيان تبقى داخل جلسات Zoom.',
        ],
      },
      {
        heading: 'لماذا نجمعها',
        body: [
          'لإدارة ملف الأسرة ومواعيد الجلسات ومتابعة تقدّم الطفل، وللتواصل مع وليّ الأمر بشأن الحساب والجلسات، ولحماية المنصة من الاستخدام المسيء.',
        ],
      },
      {
        heading: 'من يرى البيانات',
        body: [
          'وليّ الأمر: يرى ملفاته وأطفاله فقط.',
          'المعلم: يرى الطلاب المسندين إليه ومواعيد جلساتهم ونتائجها.',
          'إدارة الأكاديمية: ترى سجلات المنصة اللازمة لإدارة الحسابات والجلسات.',
          'لا نبيع البيانات ولا نشاركها مع جهات إعلانية.',
        ],
      },
      {
        heading: 'أين تُستضاف البيانات',
        body: [
          'قاعدة البيانات والمصادقة: Supabase، في منطقة فرانكفورت (الاتحاد الأوروبي).',
          'الموقع والاستضافة: Vercel.',
          'مزوّدو الخدمة هؤلاء يعالجون البيانات نيابة عن الأكاديمية لتشغيل الخدمة فقط.',
        ],
      },
      {
        heading: 'مدة الاحتفاظ',
        body: [
          'نحتفظ ببيانات الحساب ما دام الحساب قائمًا. لا يوجد حذف تلقائي مجدول بعد فترة محددة.',
          'يمكن لوليّ الأمر طلب حذف الحساب أو تصحيح بياناته في أي وقت، ويُنفَّذ الطلب يدويًا من إدارة الأكاديمية.',
        ],
      },
      {
        heading: 'حقوق وليّ الأمر',
        body: [
          'طلب نسخة من بيانات الحساب، أو تصحيحها، أو حذف الحساب وكل ما يتصل به.',
          'سحب الموافقة على معالجة البيانات يؤدي إلى إغلاق الحساب، لأن البيانات أساس تشغيل الخدمة.',
          'لأي طلب: تواصل معنا على واتساب على الرقم الظاهر في الموقع، وسنرد خلال مدة معقولة.',
        ],
      },
      {
        heading: 'الأطفال',
        body: [
          'الحساب يُنشأ بموافقة وليّ الأمر، وهو وحده من يدير ملفات الأطفال ويطلب حساب الطالب إن رغب.',
          'لا نوجّه أي تواصل تسويقي إلى الأطفال، ولا نطلب منهم بيانات بأنفسهم.',
        ],
      },
    ],
  },
  en: {
    title: 'Privacy policy',
    intro:
      'This page explains what data Elm wa Amal Academy collects, why, who can see it, and how a guardian can correct or delete it. Every account is a guardian account; children do not create accounts or sign in themselves.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Guardian details: name, email address, password (stored hashed by the authentication provider; we never see it), chosen language, and the date and version of the consent you gave.',
          'Child details entered by the guardian: the child’s name as you choose it, and year of birth. We do not ask for photos, identity numbers or addresses.',
          'Follow-up data: weekly learning goals, session times and outcomes, and the follow-up notes a teacher writes.',
          'Optional: a student username, created only with the guardian’s approval.',
          'We collect no payment details inside the platform and no lesson content: Quran, Tajweed and Nur al-Bayan material stays inside Zoom sessions.',
        ],
      },
      {
        heading: 'Why we collect it',
        body: [
          'To run the family profile, schedule sessions and follow a child’s progress, to contact the guardian about the account and sessions, and to protect the platform from misuse.',
        ],
      },
      {
        heading: 'Who can see it',
        body: [
          'Guardian: only their own profile and children.',
          'Teacher: the students assigned to them, their session times and outcomes.',
          'Academy administration: the platform records needed to manage accounts and sessions.',
          'We do not sell data or share it with advertising companies.',
        ],
      },
      {
        heading: 'Where the data is hosted',
        body: [
          'Database and authentication: Supabase, Frankfurt region (European Union).',
          'Website and hosting: Vercel.',
          'These providers process the data on the academy’s behalf only to run the service.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'Account data is kept for as long as the account exists. There is no scheduled automatic deletion after a fixed period.',
          'A guardian can ask for the account or any of its data to be corrected or deleted at any time; the request is carried out manually by the academy.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          'Request a copy of the account data, correct it, or delete the account and everything linked to it.',
          'Withdrawing consent to process the data closes the account, because that data is what runs the service.',
          'For any request, message us on WhatsApp using the number shown on the site; we reply within a reasonable time.',
        ],
      },
      {
        heading: 'Children',
        body: [
          'The account is created with the guardian’s consent, and the guardian alone manages child profiles and any student login.',
          'We send no marketing to children and never ask a child for data directly.',
        ],
      },
    ],
  },
}

export const terms: Record<'ar' | 'en', LegalDocument> = {
  ar: {
    title: 'شروط الاستخدام',
    intro:
      'باستخدامك المنصة أو إنشاء حساب، فإنك توافق على هذه الشروط بوصفك وليّ الأمر المسؤول عن الحساب وعن ملفات الأطفال المرتبطة به.',
    sections: [
      {
        heading: 'الخدمة',
        body: [
          'المنصة أداة لتنظيم ملفات الأسرة ومواعيد الجلسات ومتابعة نتائجها مع معلم الأكاديمية.',
          'الدروس نفسها تُقدَّم في جلسات مباشرة عبر Zoom، ولا تُستورد موادها أو تُخزَّن في المنصة.',
        ],
      },
      {
        heading: 'الاشتراك والدفع',
        body: [
          'الاشتراك الشهري 650 ج.م في مصر، أو 49 دولارًا أمريكيًا في الخليج وخارج مصر، مقابل 8 حصص فردية مدة كل حصة من 45 إلى 60 دقيقة.',
          'الدفع يُرتَّب مع الأكاديمية خارج المنصة، ولا تُدخل بيانات بطاقة في الموقع.',
        ],
      },
      {
        heading: 'الحساب',
        body: [
          'الحساب لوليّ الأمر وحده، ولا يجوز مشاركة كلمة المرور.',
          'أنت مسؤول عن صحة البيانات التي تدخلها، وعن إبلاغنا بأي استخدام غير مصرّح به للحساب.',
          'حساب الطالب اختياري، ويُنشأ بموافقتك، ويمكنك إيقافه في أي وقت.',
        ],
      },
      {
        heading: 'الاستخدام المقبول',
        body: [
          'يُمنع تحميل مواد تعليمية أو محتوى دروس إلى المنصة، أو استخدامها في غير ما أُنشئت له.',
          'يُمنع محاولة الوصول إلى بيانات أسرة أخرى أو تجاوز صلاحيات الحساب.',
          'يجوز للأكاديمية تعليق الحساب عند إساءة الاستخدام أو الإخلال بهذه الشروط.',
        ],
      },
      {
        heading: 'المواعيد والجلسات',
        body: [
          'تُرتَّب المواعيد بين وليّ الأمر والمعلم داخل المنصة، ويظهر كل تغيير في مساحة الأسرة.',
          'نتائج الجلسات وملاحظات المتابعة يكتبها المعلم، ويراها وليّ الأمر في حسابه.',
        ],
      },
      {
        heading: 'تعديل الشروط',
        body: [
          'قد نحدّث هذه الشروط عند تغيّر الخدمة، ويظهر تاريخ آخر تحديث أعلى الصفحة.',
          'استمرار استخدام الحساب بعد التحديث يعني الموافقة على النسخة المحدّثة.',
        ],
      },
      {
        heading: 'التواصل',
        body: ['لأي استفسار عن هذه الشروط، تواصل معنا على واتساب على الرقم الظاهر في الموقع.'],
      },
    ],
  },
  en: {
    title: 'Terms of use',
    intro:
      'By using the platform or creating an account you accept these terms as the guardian responsible for the account and for the child profiles linked to it.',
    sections: [
      {
        heading: 'The service',
        body: [
          'The platform organises the family profile, session times and follow-up of outcomes with the academy’s teacher.',
          'Lessons themselves take place live on Zoom; their material is not imported or stored in the platform.',
        ],
      },
      {
        heading: 'Subscription and payment',
        body: [
          'The monthly subscription is 650 EGP in Egypt, or 49 USD in the Gulf and elsewhere, for 8 individual sessions of 45 to 60 minutes each.',
          'Payment is arranged with the academy outside the platform, and no card details are entered on the site.',
        ],
      },
      {
        heading: 'The account',
        body: [
          'The account belongs to the guardian alone, and the password must not be shared.',
          'You are responsible for the accuracy of the details you enter and for telling us about any unauthorised use of the account.',
          'A student login is optional, is created with your approval, and can be disabled at any time.',
        ],
      },
      {
        heading: 'Acceptable use',
        body: [
          'Uploading lesson material or teaching content to the platform, or using it for anything other than its purpose, is not allowed.',
          'Attempting to reach another family’s data or to bypass account permissions is not allowed.',
          'The academy may suspend an account for misuse or for breaking these terms.',
        ],
      },
      {
        heading: 'Sessions',
        body: [
          'Times are arranged between the guardian and the teacher inside the platform, and every change appears in the family space.',
          'Session outcomes and follow-up notes are written by the teacher and shown to the guardian in the account.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: [
          'We may update these terms when the service changes; the last-updated date appears at the top of the page.',
          'Continuing to use the account after an update means you accept the updated version.',
        ],
      },
      {
        heading: 'Contact',
        body: ['For any question about these terms, message us on WhatsApp using the number shown on the site.'],
      },
    ],
  },
}
