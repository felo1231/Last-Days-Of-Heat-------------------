// ── Weekly events ────────────────────────────────────────────────────────────
// Events open two days a week: Thursday + Friday (getDay 4 and 5).
// The strategic tower event (أبراج الميراج) has 100 levels: the first 10 open
// on the first Thu–Fri, the next 10 on the following Thu–Fri, and so on.
//
// TEST OVERRIDE: force event window open on specific calendar dates so you can
// play/test outside Thu–Fri. After those dates, schedule is normal again.
// Remove TEST_OPEN_DATES entries (or empty the array) when done testing.

/** YYYY-MM-DD local dates that force windowed events open (for testing). */
const TEST_OPEN_DATES = [
  '2026-12-15', // today — test tower now; auto-expires after this day
]

function ymd(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function isTestEventDay(now = new Date()) {
  return TEST_OPEN_DATES.includes(ymd(now))
}

// Anchor: a Thursday. Week 0 = the first Thu–Fri the event is live.
const ANCHOR = new Date(2026, 11, 10, 0, 0, 0) // 2026-12-10 is a Thursday
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export const TOWER_LEVELS_TOTAL = 100
export const TOWER_LEVELS_PER_WEEK = 10

export function weekIndex(now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - ANCHOR.getTime()) / WEEK_MS))
}

export function isEventDay(now = new Date()) {
  // Temporary test days (e.g. today) → open; otherwise Thu/Fri only
  if (isTestEventDay(now)) return true
  const d = now.getDay()
  return d === 4 || d === 5 // Thursday or Friday
}

// How many tower levels are unlocked by the calendar (10 per Thu–Fri passed).
export function towerLevelsUnlocked(now = new Date()) {
  return Math.min(TOWER_LEVELS_TOTAL, (weekIndex(now) + 1) * TOWER_LEVELS_PER_WEEK)
}

// ms until the next Thursday 00:00 (or Friday end if we're mid-window and
// asking when it closes is more useful — callers pick).
export function msUntilNextOpen(now = new Date()) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  let add = 0
  const day = d.getDay()
  if (isEventDay(now)) return 0 // open right now (incl. test days)
  add = (4 - day + 7) % 7 || 7
  d.setTime(d.getTime() + add * DAY_MS)
  return Math.max(0, d.getTime() - now.getTime())
}

export function msUntilClose(now = new Date()) {
  if (!isEventDay(now)) return 0
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  // Test day: close at local midnight tonight
  if (isTestEventDay(now)) {
    d.setTime(d.getTime() + DAY_MS)
    return Math.max(0, d.getTime() - now.getTime())
  }
  if (d.getDay() === 4) d.setTime(d.getTime() + 2 * DAY_MS) // Thu → Sat 00:00
  else d.setTime(d.getTime() + DAY_MS) // Fri → Sat 00:00
  return d.getTime() - now.getTime()
}

export function fmtDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d}ي ${h}س`
  if (h > 0) return `${h}س ${m}د`
  return `${m}د`
}

export const EVENTS = [
  {
    id: 'towers',
    icon: '🗼',
    name: 'أبراج الميراج',
    type: 'استراتيجي',
    color: '#8FF0D8',
    windowed: true, // Thu–Fri only (plus TEST_OPEN_DATES)
    scene: 'tower',
    desc: 'ابنِ الأبراج ورقّها لصدّ أمواج العقارب والعقبان. 100 مستوى — تُفتح 10 مستويات كل خميس وجمعة. جوائز ضخمة ومتصدرين.',
    rewards: '🪙 عملات · 🎟️ نقاط أحداث · 📦 صناديق كل 5 مستويات',
  },
  {
    id: 'race',
    icon: '🏁',
    name: 'سباق العقبان',
    type: 'سباق',
    color: '#FFC94D',
    windowed: false, // always playable
    scene: 'race',
    desc: 'سباق سرعة بين 10 متسابقين على خطوط الرمال. اعملات ونجوم وصناديق هدايا على المسار، وعقارب صفراء وعقبان تعترض طريقك.',
    rewards: '🪙 عملات · 🎟️ نقاط حسب المركز · 📦 لأول 3 مراكز',
  },
  {
    id: 'stars',
    icon: '⭐',
    name: 'مطر النجوم',
    type: 'مهمات',
    color: '#FFE066',
    windowed: true,
    scene: null, // passive: boosts mission progress in normal play
    desc: 'أثناء الحدث، تتقدم مهماتك بضعف السرعة في الوضع العادي — كل 4 مهمات = ⭐ تضاعف مدة سباقك.',
    rewards: '⭐ تقدّم مهمات ×2',
  },
  {
    id: 'coins',
    icon: '🪙',
    name: 'حمى الذهب',
    type: 'جمع',
    color: '#FFB15C',
    windowed: true,
    scene: null, // passive: richer coin drops in normal play
    desc: 'أثناء الحدث، تسقط عملات الكثبان بكثرة من الموارد والصناديق في الوضع العادي.',
    rewards: '🪙 عملات ×3 من الغنائم',
  },
]

export function eventState(ev, now = new Date()) {
  const open = !ev.windowed || isEventDay(now)
  return {
    open,
    closesIn: open && ev.windowed ? msUntilClose(now) : 0,
    opensIn: open ? 0 : msUntilNextOpen(now),
    testDay: isTestEventDay(now),
  }
}
