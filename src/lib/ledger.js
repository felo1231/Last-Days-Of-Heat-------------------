const RUNS = 'scorchquest.runs'
const SCAVENGERS = 'scorchquest.scavengers'
const CACHES = 'scorchquest.caches'
const NAME = 'scorchquest.name'

const SEEDS = [
  { id: 'seed-layla', name: 'Layla', hero: 'Nour', x: 1040, y: 1180, loot: { water: 2, fabric: 1 } },
  { id: 'seed-karim', name: 'Karim', hero: 'Farid', x: 2680, y: 980, loot: { metal: 2, tech: 1 } },
  { id: 'seed-huda', name: 'Huda', hero: 'Sahar', x: 2460, y: 2480, loot: { water: 1, food: 1 } },
  { id: 'seed-omar', name: 'Omar', hero: 'Rami', x: 1120, y: 2520, loot: { wood: 2, metal: 1 } },
]

const SCAVENGER_SEEDS = [
  { id: 'sc-1', name: 'Layla', hero: 'Nour', resources: 42, gathered: 28, water: 8, metal: 10 },
  { id: 'sc-2', name: 'Karim', hero: 'Farid', resources: 36, gathered: 22, water: 4, metal: 14 },
  { id: 'sc-3', name: 'Huda', hero: 'Sahar', resources: 29, gathered: 19, water: 9, metal: 5 },
]

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const v = JSON.parse(raw)
    return v ?? fallback
  } catch {
    return fallback
  }
}

export function readName() {
  try {
    return localStorage.getItem(NAME) || ''
  } catch {
    return ''
  }
}

export function saveName(name) {
  try {
    localStorage.setItem(NAME, String(name || '').slice(0, 18))
  } catch {
    /* private mode */
  }
}

export function readRuns() {
  const rows = readJson(RUNS, [])
  return Array.isArray(rows) ? rows : []
}

export function saveRun(run) {
  const rows = readRuns()
  rows.push({
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: run.name,
    score: run.score,
    hero: run.hero,
    day: run.day,
    seconds: run.seconds,
    zones: run.zones,
    gathered: run.gathered || 0,
    resources: run.resources || run.resourceTotal || 0,
    objectives: run.objectives || 0,
  })
  rows.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
  const top = rows.slice(0, 20)
  try {
    localStorage.setItem(RUNS, JSON.stringify(top))
  } catch {
    /* quota */
  }

  // Also rank scavengers by total resources hauled in a single run
  saveScavenger({
    name: run.name,
    hero: run.hero,
    resources: run.resources || run.resourceTotal || 0,
    gathered: run.gathered || 0,
    water: run.resGained?.water || 0,
    wood: run.resGained?.wood || 0,
    metal: run.resGained?.metal || 0,
    fabric: run.resGained?.fabric || 0,
    food: run.resGained?.food || 0,
    tech: run.resGained?.tech || 0,
    day: run.day,
    score: run.score,
  })

  return top
}

export function readScavengers() {
  const rows = readJson(SCAVENGERS, [])
  const list = Array.isArray(rows) ? rows : []
  // Show seeds only when the player has no entries yet
  if (!list.length) return SCAVENGER_SEEDS
  return list
}

export function saveScavenger(entry) {
  const resources = Number(entry.resources) || 0
  if (resources <= 0) return readScavengers()
  const rows = readJson(SCAVENGERS, [])
  const list = Array.isArray(rows) ? rows : []
  list.push({
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: entry.name,
    hero: entry.hero,
    resources,
    gathered: entry.gathered || 0,
    water: entry.water || 0,
    wood: entry.wood || 0,
    metal: entry.metal || 0,
    fabric: entry.fabric || 0,
    food: entry.food || 0,
    tech: entry.tech || 0,
    day: entry.day || 1,
    score: entry.score || 0,
  })
  list.sort((a, b) => (Number(b.resources) || 0) - (Number(a.resources) || 0))
  const top = list.slice(0, 20)
  try {
    localStorage.setItem(SCAVENGERS, JSON.stringify(top))
  } catch {
    /* quota */
  }
  return top
}

export function readCaches() {
  const extra = readJson(CACHES, [])
  return [...SEEDS, ...(Array.isArray(extra) ? extra : [])]
}

export function leaveCache(cache) {
  const extra = readJson(CACHES, [])
  const list = Array.isArray(extra) ? extra : []
  list.push({
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    ...cache,
  })
  try {
    localStorage.setItem(CACHES, JSON.stringify(list.slice(-12)))
  } catch {
    /* quota */
  }
}
