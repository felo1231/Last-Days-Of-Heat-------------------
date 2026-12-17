/** In-game mailbox — news, tips, and story updates for the player. */

const KEY = 'scorchquest.mail.v1'
const READ_KEY = 'scorchquest.mail.read.v1'
const STORY_KEY = 'scorchquest.story.seen.v1'

/** Built-in catalog — always merged into the player inbox. */
export const MAIL_CATALOG = [
  {
    id: 'welcome',
    icon: '📜',
    title: 'أهلاً بك في أيام الحر الأخيرة',
    from: 'رواة الكثبان',
    date: 'اليوم',
    body:
      'قديماً عاش الإنسان على الهضاب والمرتفعات حيث الهواء أبرد والماء أقرب.\n' +
      'ثم نزلوا من فوق — طلباً للأرض والزرع — واستقروا في الصحراء، قريباً من نهر النيل.\n' +
      'الآن الشمس لا ترحم، والرمال تبتلع الظل. مهمتك أن تبقى حياً… يوماً بعد يوم.',
    tag: 'قصة',
  },
  {
    id: 'how-play',
    icon: '🎮',
    title: 'كيف تلعب',
    from: 'دليل الناجي',
    date: 'دائم',
    body:
      '• امشِ فوق الصناديق لجمع الموارد\n' +
      '• افتح ورشة الصنع لبناء ظل ومعدات تبريد\n' +
      '• راقب الحرارة والعطش — الظل والماء حياتك\n' +
      '• استكشف 6 مناطق على الخريطة\n' +
      '• الأحداث (سباق / أبراج) من زر 🎪',
    tag: 'دليل',
  },
  {
    id: 'events',
    icon: '🎪',
    title: 'أحداث الأسبوع',
    from: 'مجلس الميراج',
    date: 'خميس–جمعة',
    body:
      'أبراج الميراج تُفتح الخميس والجمعة (وأحياناً أيام اختبار).\n' +
      'سباق العقبان متاح دائماً — اجمع عملات ونجوم وصناديق.\n' +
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
      'ليث (النصل) وزينب (نادية الميراج) متاحان في تبويب الأبطال داخل الأحداث.\n' +
      'اشترِ بالعملات ونقاط الأحداث، ثم رقِّ مستواهم.\n' +
      'الشكل الجديد يظهر في قائمة الاختيار بعد الشراء.',
    tag: 'تحديث',
  },
  {
    id: 'nile',
    icon: '🌊',
    title: 'قرب النيل… والرمال',
    from: 'مؤرخ القوافل',
    date: 'أسطورة',
    body:
      'لما نزل الناس من الهضاب، بنوا على حافة الصحراء قرب مجرى النيل.\n' +
      'الواحة المنسية في الجنوب الشرقي هي آخر أثر لذلك العهد — ماء مفتوح، ظل نادر، وذكريات طين أخضر تحت الرمل.',
    tag: 'قصة',
  },
  {
    id: 'offline',
    icon: '📴',
    title: 'اللعب بدون إنترنت',
    from: 'النظام',
    date: 'معلومة',
    body:
      'بعد أول تحميل تعمل اللعبة دون إنترنت.\n' +
      'سجل النتائج والكاش والمخزون محفوظون على هذا الجهاز.\n' +
      'ضيف / جوجل — نفس الجهاز، نفس التقدم المحلي.',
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
