// ── Economy store: coins, event points, star rank, missions, heroes, gifts ───
// Persisted per-device in localStorage. Scenes report gameplay through track();
// the store advances missions and awards +1 ⭐ every MISSIONS_PER_STAR missions.
import {
  MISSION_CYCLE, MISSIONS_PER_STAR, RACE, GIFT_BOX, HERO_LEVEL_GROWTH,
} from '../game/data/economy'
import { isEventDay, towerLevelsUnlocked } from '../game/data/events'

const KEY = 'scorchquest.eco.v2'

const DEFAULTS = () => ({
  coins: 300,
  ep: 0,
  starRank: 1,
  missionsDone: 0,
  missionProgress: 0, // progress on the current mission
  lifetime: {}, // per-field lifetime counters
  upgrades: { boots: 0, magnet: 0, shield: 0, luck: 0 },
  heroLevels: {}, // heroId -> level (base heroes start at 1)
  ownedHeroes: [], // shop hero ids
  gifts: 1, // starting gift box
  raceBest: 0, // best placement (1 = best)
  raceRuns: 0,
  towerLevel: 0, // highest tower level completed
  towerKills: 0,
  lastGiftRoll: null,
  log: [], // recent activity feed
})

let state = null
const listeners = new Set()

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      state = { ...DEFAULTS(), ...parsed, upgrades: { ...DEFAULTS().upgrades, ...(parsed.upgrades || {}) } }
      return
    }
  } catch { /* fresh start */ }
  state = DEFAULTS()
  save()
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* per-device only */ }
}

function emit() {
  save()
  for (const fn of listeners) fn(state)
}

export function ecoOnChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function eco() {
  if (!state) load()
  return state
}

// ── currencies ───────────────────────────────────────────────────────────────
export function addCoins(n) { eco().coins = Math.max(0, eco().coins + Math.round(n)); emit() }
export function addEP(n) { eco().ep = Math.max(0, eco().ep + Math.round(n)); emit() }
export function addGifts(n) { eco().gifts = Math.max(0, eco().gifts + Math.round(n)); emit() }

export function spend(cost) {
  // cost: { coins?, ep? } — returns true and deducts, or false untouched.
  const s = eco()
  if ((cost.coins || 0) > s.coins) return false
  if ((cost.ep || 0) > s.ep) return false
  s.coins -= cost.coins || 0
  s.ep -= cost.ep || 0
  emit()
  return true
}

// ── missions & star rank ─────────────────────────────────────────────────────
export function currentMission() {
  const s = eco()
  const idx = s.missionsDone % MISSION_CYCLE.length
  const cycle = Math.floor(s.missionsDone / MISSION_CYCLE.length)
  const def = MISSION_CYCLE[idx]
  const target = def.base * (cycle + 1)
  return { ...def, target, cycle, idx, progress: Math.min(s.missionProgress, target) }
}

export function track(field, amount = 1) {
  const s = eco()
  s.lifetime[field] = (s.lifetime[field] || 0) + amount
  const m = currentMission()
  if (m.field !== field || amount <= 0) return null
  // Star Shower event: double mission progress in normal play fields.
  const doubled = isEventDay() && (field === 'gather' || field === 'craft' || field === 'drops' || field === 'zones')
  return addMissionProgress(Math.round(amount * (doubled ? 2 : 1)))
}

// Add raw mission progress (from gameplay or gift boxes) and resolve completion.
export function addMissionProgress(amount) {
  const s = eco()
  s.missionProgress += amount
  let leveled = null
  while (s.missionProgress >= currentMission().target) {
    const done = currentMission()
    s.missionProgress -= done.target
    s.coins += done.reward.coins
    s.ep += done.reward.ep
    s.missionsDone += 1
    s.log.unshift(`✅ ${done.label.replace('{n}', done.target)} · +${done.reward.coins}🪙 +${done.reward.ep}🎟️`)
    leveled = { mission: done, coins: done.reward.coins, ep: done.reward.ep }
    if (s.missionsDone % MISSIONS_PER_STAR === 0 && s.starRank < RACE.maxRank) {
      s.starRank += 1
      leveled.starRank = s.starRank
      s.log.unshift(`⭐ ترقية النجوم! المضاعف ×${s.starRank} — مدة السباق ${raceDuration()} ث`)
    }
  }
  s.log = s.log.slice(0, 12)
  emit()
  return leveled
}

export function raceDuration() {
  return RACE.baseSeconds * eco().starRank
}

// ── race upgrades ────────────────────────────────────────────────────────────
export function upgradeLevel(id) { return eco().upgrades[id] || 0 }

export function buyUpgrade(id, cost) {
  if (!spend(cost)) return false
  eco().upgrades[id] = upgradeLevel(id) + 1
  emit()
  return true
}

// ── race results ─────────────────────────────────────────────────────────────
export function recordRace({ place, coins, ep, gifts }) {
  const s = eco()
  s.raceRuns += 1
  if (!s.raceBest || place < s.raceBest) s.raceBest = place
  s.coins += coins
  s.ep += ep
  s.gifts += gifts || 0
  s.log.unshift(`🏁 سباق — مركز ${place}/10 · +${coins}🪙 +${ep}🎟️${gifts ? ' +📦' : ''}`)
  s.log = s.log.slice(0, 12)
  emit()
  return place <= 3 ? track('raceTop', 1) : null
}

// ── heroes ───────────────────────────────────────────────────────────────────
export function heroLevel(id) {
  const s = eco()
  const base = s.ownedHeroes.includes(id) ? shopHeroBase(id) : 1
  return base + (s.heroLevels[id] || 0)
}

function shopHeroBase(id) {
  return id === 'hero5' ? 5 : id === 'hero6' ? 8 : 1
}

export function ownsHero(id) {
  return id.startsWith('hero') && Number(id.slice(4)) <= 4 ? true : eco().ownedHeroes.includes(id)
}

export function buyHero(id, cost) {
  if (ownsHero(id)) return false
  if (!spend(cost)) return false
  eco().ownedHeroes.push(id)
  emit()
  return true
}

export function buyHeroLevel(id, cost) {
  if (!ownsHero(id)) return false
  if (!spend(cost)) return false
  eco().heroLevels[id] = (eco().heroLevels[id] || 0) + 1
  emit()
  return true
}

// Stat multiplier a hero's total level applies in the survival run.
export function heroLevelMuls(id) {
  const lvl = heroLevel(id) - 1 // level 1 = base stats
  const g = HERO_LEVEL_GROWTH
  return {
    speed: 1 + g.speed * lvl,
    gather: 1 + g.gather * lvl,
    heatMul: Math.max(0.55, 1 + g.heatMul * lvl),
    waterMul: Math.max(0.6, 1 + g.waterMul * lvl),
    craftMul: Math.max(0.5, 1 + g.craftMul * lvl),
  }
}

// ── gift boxes ───────────────────────────────────────────────────────────────
export function rollGift() {
  const s = eco()
  if (s.gifts <= 0) return null
  s.gifts -= 1
  const pool = GIFT_BOX.loot
  const total = pool.reduce((a, b) => a + b.weight, 0)
  let roll = Math.random() * total
  let picked = pool[0]
  for (const p of pool) { if (roll < p.weight) { picked = p; break } roll -= p.weight }
  const out = { kind: picked.kind }
  if (picked.kind === 'coins') { out.amount = picked.min + Math.floor(Math.random() * (picked.max - picked.min)); s.coins += out.amount }
  else if (picked.kind === 'ep') { out.amount = picked.min + Math.floor(Math.random() * (picked.max - picked.min)); s.ep += out.amount }
  else if (picked.kind === 'missionBoost') { out.amount = picked.amount; addMissionProgress(picked.amount) }
  else if (picked.kind === 'gift') { out.amount = 1; s.gifts += 1 }
  s.lastGiftRoll = out
  s.log.unshift(`📦 صندوق هدية — ${giftLabel(out)}`)
  s.log = s.log.slice(0, 12)
  emit()
  return out
}

export function giftLabel(out) {
  if (!out) return ''
  if (out.kind === 'coins') return `+${out.amount} 🪙`
  if (out.kind === 'ep') return `+${out.amount} 🎟️`
  if (out.kind === 'missionBoost') return `تقدّم مهمات +${out.amount}`
  return '📦 صندوق إضافي!'
}

export function buyGiftBox() {
  if (!spend(GIFT_BOX.cost)) return false
  eco().gifts += 1
  emit()
  return true
}

// ── tower event ──────────────────────────────────────────────────────────────
export function recordTowerWin(level, kills) {
  const s = eco()
  s.towerKills += kills
  const isNewBest = level > s.towerLevel
  if (isNewBest) s.towerLevel = level
  const coins = 90 + level * 15
  const ep = 18 + level * 3
  const gift = level % 5 === 0 ? 1 : 0
  s.coins += coins
  s.ep += ep
  s.gifts += gift
  s.log.unshift(`🗼 أبراج الميراج — مستوى ${level} ✅ · +${coins}🪙 +${ep}🎟️${gift ? ' +📦' : ''}`)
  s.log = s.log.slice(0, 12)
  emit()
  track('towerKills', kills)
  return { coins, ep, gift, isNewBest }
}

// ── tower leaderboard (local + rival bots) ───────────────────────────────────
const BOT_NAMES = [
  'صقر الصحراء', 'ثعلب الكثبان', 'أم زهر', 'ابن النمل', 'ورد الرمال',
  'العقاب الأسود', 'نورة', 'رشيد', 'سموم', 'برق الواحة', 'حارس الواحة', 'ليث',
]

export function towerLeaderboard(now = new Date()) {
  const week = Math.max(1, Math.floor(towerLevelsUnlocked(now) / 10))
  // Deterministic-ish bots: seeded by week so the board feels alive but stable.
  const seedBase = week * 7919
  const bots = BOT_NAMES.map((name, i) => {
    const pseudo = Math.abs(Math.sin(seedBase + i * 137)) 
    const level = Math.max(1, Math.min(towerLevelsUnlocked(now), Math.round(pseudo * week * 10)))
    return { name, level, you: false }
  })
  const rows = [...bots]
  const me = eco().towerLevel
  if (me > 0) rows.push({ name: 'أنت', level: me, you: true })
  rows.sort((a, b) => b.level - a.level)
  return rows.slice(0, 12)
}

export function resetEconomy() {
  state = DEFAULTS()
  emit()
}
