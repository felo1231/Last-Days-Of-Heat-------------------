// ── Economy: currencies, missions, race upgrades, shop heroes ────────────────
// Coins (🪙 Dune Coins) + Event Points (🎟️) + Star Rank (⭐) drive everything
// outside the survival run: the Subway-style race, the tower event and the shop.

export const CURRENCY = {
  coin: { icon: '🪙', name: 'عملة الكثبان', color: '#FFC94D' },
  ep: { icon: '🎟️', name: 'نقاط الأحداث', color: '#8FF0D8' },
  star: { icon: '⭐', name: 'نجوم', color: '#FFE066' },
}

// Base race duration (seconds) — multiplied by the star rank.
// Star rank 2 → 3 min, rank 3 → 4.5 min … (every 4 missions = +1 star).
export const RACE = {
  baseSeconds: 90,
  starTimeBonus: 2, // +seconds per ⭐ collected mid-race
  lanes: 3,
  maxRank: 5,
}

// Race upgrades — Subway-style, 5 levels each, bought with coins + event points.
export const RACE_UPGRADES = [
  {
    id: 'boots', icon: '👟', name: 'حذاء الرمال',
    desc: 'سرعة أكبر في السباق',
    perLevel: '+4% سرعة',
    effect: (lvl) => 1 + 0.04 * lvl,
    cost: (lvl) => ({ coins: 120 * (lvl + 1), ep: 8 * (lvl + 1) }),
    max: 5,
  },
  {
    id: 'magnet', icon: '🧲', name: 'مغناطيس الكثبان',
    desc: 'يجذب العملات من مسافة أبعد',
    perLevel: '+28% نطاق الجذب',
    effect: (lvl) => 1 + 0.28 * lvl,
    cost: (lvl) => ({ coins: 150 * (lvl + 1), ep: 10 * (lvl + 1) }),
    max: 5,
  },
  {
    id: 'shield', icon: '🛡️', name: 'درع الواحة',
    desc: 'يبدأ كل سباق بدرع يمتص عثرة واحدة',
    perLevel: 'درع + تعافي أسرع',
    effect: (lvl) => lvl,
    cost: (lvl) => ({ coins: 200 * (lvl + 1), ep: 14 * (lvl + 1) }),
    max: 5,
  },
  {
    id: 'luck', icon: '🍀', name: 'حظ الميراج',
    desc: 'صناديق هدايا ونجوم أكثر على المسار',
    perLevel: '+15% ظهور',
    effect: (lvl) => 1 + 0.15 * lvl,
    cost: (lvl) => ({ coins: 180 * (lvl + 1), ep: 12 * (lvl + 1) }),
    max: 5,
  },
]

// Shop heroes — new heroes bought at higher starting levels.
export const SHOP_HEROES = [
  {
    id: 'hero5',
    name: 'ليث',
    nameAr: 'ليث',
    role: 'النصل',
    roleAr: 'النصل',
    baseLevel: 5,
    idle: 'hero5_idle',
    run: 'hero5_run',
    sprite: 'hero5',
    accent: '#FFC94D',
    tint: null,
    perk: 'بطل نخبة — يبدأ من المستوى 5 · سرعة النصل',
    stats: { gather: 1.2, speed: 1.1, heatMul: 0.9, waterMul: 0.95, craftMul: 0.95 },
    bars: { endurance: 0.85, speed: 0.9, scavenge: 0.55, build: 0.5 },
    cost: { coins: 900, ep: 160 },
  },
  {
    id: 'hero6',
    name: 'زينب',
    nameAr: 'زينب',
    role: 'نادية الميراج',
    roleAr: 'نادية الميراج',
    baseLevel: 8,
    idle: 'hero6_idle',
    run: 'hero6_run',
    sprite: 'hero6',
    accent: '#B08CFF',
    tint: null,
    perk: 'بطلة أسطورية — تبدأ من المستوى 8 · هالة الميراج',
    stats: { gather: 1.3, speed: 1.05, heatMul: 0.8, waterMul: 0.85, craftMul: 0.9 },
    bars: { endurance: 0.7, speed: 0.75, scavenge: 0.7, build: 0.8 },
    cost: { coins: 2400, ep: 520 },
  },
]

// Level-up an owned hero: cost scales with the level being gained.
export function heroLevelCost(level) {
  return { coins: 110 * level, ep: 9 * level }
}

// Per-level stat growth applied on top of the hero's base stats.
export const HERO_LEVEL_GROWTH = {
  speed: 0.03, // +3% speed / level
  gather: 0.04, // +4% scavenge / level
  heatMul: -0.02, // −2% heat gain / level
  waterMul: -0.01, // −1% thirst / level
  craftMul: -0.02, // −2% build cost / level
}

// Missions — complete 4 to earn +1 ⭐ star rank (race duration × rank).
// The cycle repeats with rising targets: cycle n multiplies targets by n.
export const MISSION_CYCLE = [
  { field: 'gather', base: 15, icon: '🎒', label: 'اجمع {n} مورد في الصحراء', reward: { coins: 60, ep: 6 } },
  { field: 'craft', base: 3, icon: '🔧', label: 'اصنع {n} أدوات أو مأوى', reward: { coins: 70, ep: 6 } },
  { field: 'drops', base: 2, icon: '📦', label: 'افتح {n} صناديق إمداد', reward: { coins: 80, ep: 8 } },
  { field: 'surviveDay', base: 2, icon: '🌙', label: 'اعش حتى اليوم {n}', reward: { coins: 90, ep: 8 } },
  { field: 'raceCoins', base: 50, icon: '🪙', label: 'اجمع {n} عملة في السباق', reward: { coins: 100, ep: 10 } },
  { field: 'towerKills', base: 18, icon: '🏹', label: 'دمّر {n} عدو بالأبراج', reward: { coins: 110, ep: 10 } },
  { field: 'zones', base: 3, icon: '🗺️', label: 'اكتشف {n} مناطق جديدة', reward: { coins: 90, ep: 8 } },
  { field: 'raceTop', base: 1, icon: '🏁', label: 'احقق مركزًا ضمن الثلاثة الأوائل في السباق', reward: { coins: 140, ep: 14 } },
]

export const MISSIONS_PER_STAR = 4

// Gift box contents — rolled on open.
export const GIFT_BOX = {
  cost: { coins: 250 }, // buying extra boxes
  loot: [
    { kind: 'coins', min: 80, max: 260, weight: 45 },
    { kind: 'ep', min: 25, max: 80, weight: 30 },
    { kind: 'missionBoost', amount: 2, weight: 15 },
    { kind: 'gift', amount: 1, weight: 10 }, // a box inside a box 🙂
  ],
}

// Race rewards by final placement (1..10).
export function raceRewards(place, coinsCollected, starsCollected) {
  const placeEP = [60, 45, 35, 26, 20, 15, 12, 10, 8, 6][Math.min(9, Math.max(0, place - 1))]
  return {
    ep: placeEP,
    coinsBonus: Math.max(0, 11 - place) * 10,
    gift: place <= 3, // top 3 get a gift box
    stars: starsCollected,
  }
}

// Bots racing against you — flavor names for the 9 rivals.
export const RIVALS = [
  'Falcon', 'Sands', 'Zahra', 'Cobra', 'Ember',
  'Dune Fox', 'Noor', 'Rashid', 'Sirocco',
]
