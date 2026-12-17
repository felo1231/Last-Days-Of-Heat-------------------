/** In-game mailbox — news, tips, and story updates for the player. */

const KEY = 'scorchquest.mail.v1'
const READ_KEY = 'scorchquest.mail.read.v1'
const STORY_KEY = 'scorchquest.story.seen.v1'

/** Built-in catalog — always merged into the player inbox. */
export const MAIL_CATALOG = [
  {
    id: 'welcome',
    icon: '📜',
    title: 'محاكاة توعوية — ليست ترفيهاً فقط',
    from: 'فريق التوعية المناخية',
    date: 'اليوم',
    body:
      '«أيام الحر الأخيرة» محاكاة تفاعلية للتوعية بمخاطر الاحتباس الحراري والتغيرات المناخية.
' +
      'الفكرة: النجاة تحت حرٍ شديد = درس عملي عن التكيّف والترشيد في واقع مناخي يتغير.
' +
      'البيئة مستوحاة من صحراء مصر وحوض النيل.',
    tag: 'رسالة المشروع',
  },
  {
    id: 'egypt',
    icon: '🇪🇬',
    title: 'هوية مصرية في الخريطة',
    from: 'رواة وادي النيل',
    date: 'دائم',
    body:
      '• الهضاب ثم النزول نحو السهل — كما في تاريخ الاستقرار قرب النيل
' +
      '• صحراء وواحات مستوحاة من الصحراء الغربية المصرية
' +
      '• موجات حر وعواصف رملية مألوفة في الصعيد والدلتا
' +
      '• الواحة والماء رمز شريان النيل',
    tag: 'هوية',
  },
  {
    id: 'how-play',
    icon: '🎮',
    title: 'كيف تلعب… وتتعلم',
    from: 'دليل الناجي الواعي',
    date: 'دائم',
    body:
      '• امشِ فوق الصناديق لجمع الموارد
' +
      '• اصنع ظلاً ومعدات تبريد (تكيّف)
' +
      '• راقب الحرارة والعطش — ترشيد = بقاء
' +
      '• أثناء اللعب تظهر «معلومة بيئية»
' +
      '• زر 🌱 في القائمة يفتح معلومة في أي وقت',
    tag: 'دليل',
  },
  {
    id: 'eco-tips',
    icon: '🌱',
    title: 'معلومات بيئية داخل الجولة',
    from: 'مرصد المناخ',
    date: 'تحديث',
    body:
      'عند موجة حر أو عاصفة أو بداية يوم جديد قد تظهر نافذة تعليمية:
' +
      'أسباب ارتفاع الحرارة، ترشيد الطاقة والماء، التشجير، والتحدّي المناخي في مصر.
' +
      'كل معلومة مربوطة بقدرتك على البقاء داخل المحاكاة.',
    tag: 'تعليمي',
  },
  {
    id: 'community',
    icon: '🤝',
    title: 'خدمة المجتمع',
    from: 'لجنة الوعي',
    date: 'رسالة',
    body:
      'الهدف خدمة المجتمع بالتوعية لا التسلية فقط.
' +
      'شارك المحاكاة مع الأهل والطلاب: النقاش بعد اللعب جزء من الأثر.
' +
      'قرارات صغيرة يومية (طاقة، ماء، ظل أخضر) تحمي الجميع من حرٍ أشد.',
    tag: 'مجتمع',
  },
  {
    id: 'events',
    icon: '🎪',
    title: 'أحداث الأسبوع',
    from: 'مجلس الميراج',
    date: 'خميس–جمعة',
    body:
      'أبراج الميراج تُفتح الخميس والجمعة.
' +
      'سباق العقبان متاح دائماً.
' +
      'كل 4 مهمات = ⭐ تزيد مدة السباق.',
    tag: 'أحداث',
  },
  {
    id: 'heroes-shop',
    icon: '🦸',
    title: 'أبطال المتجر',
    from: 'سوق الواحة',
    date: 'جديد',
    body:
      'ليث (النصل) وزينب (نادية الميراج) من متجر الأحداث.
' +
      'اشترِ بالعملات ونقاط الأحداث ثم رقِّ مستواهم.',
    tag: 'تحديث',
  },
  {
    id: 'offline',
    icon: '📴',
    title: 'اللعب بدون إنترنت',
    from: 'النظام',
    date: 'معلومة',
    body:
      'بعد أول تحميل تعمل المحاكاة دون إنترنت.
' +
      'التقدم والسجل على هذا الجهاز.',
    tag: 'نظام',
  },
]


function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    /* ignore */
  }
}

export function storySeen() {
  try {
    return localStorage.getItem(STORY_KEY) === '1'
  } catch {
    return false
  }
}

export function markStorySeen() {
  try {
    localStorage.setItem(STORY_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function readIds() {
  return new Set(loadJson(READ_KEY, []))
}

export function markRead(id) {
  const s = readIds()
  s.add(id)
  saveJson(READ_KEY, [...s])
}

export function markAllRead() {
  saveJson(READ_KEY, MAIL_CATALOG.map((m) => m.id))
}

export function listMail() {
  const read = readIds()
  // player can have extra custom mails later
  const extra = loadJson(KEY, [])
  const all = [...MAIL_CATALOG, ...extra]
  // de-dupe by id, catalog first
  const map = new Map()
  for (const m of all) map.set(m.id, m)
  return [...map.values()].map((m) => ({ ...m, unread: !read.has(m.id) }))
}

export function unreadCount() {
  return listMail().filter((m) => m.unread).length
}

/** Push a custom mail (e.g. reward notice). */
export function pushMail(mail) {
  const extra = loadJson(KEY, [])
  const id = mail.id || `m-${Date.now()}`
  extra.unshift({ ...mail, id, date: mail.date || 'الآن' })
  saveJson(KEY, extra.slice(0, 40))
  return id
}
