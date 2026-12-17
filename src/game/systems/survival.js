// Pure survival simulation — no Phaser, no DOM. One call per frame.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

// 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset
export const sunAt = (t) => Math.max(0, Math.sin((t - 0.25) * Math.PI * 2))

export function createStats() {
  return { water: 100, maxWater: 100, temp: 37, hp: 100, energy: 100 }
}

export function ambientTemp(t, zoneHeat, weather) {
  let a = (20 + sunAt(t) * 47) * zoneHeat
  if (weather === 'heatwave') a += 14 * sunAt(t)
  if (weather === 'sandstorm') a -= 7
  if (weather === 'dryspell') a += 4
  return a
}

/**
 * ctx: { ambient, inShelter, inWater, inCool, moving, weather, exposed,
 *        heatMul, waterMul, hasFan, shelterTier, tier }
 */
export function stepSurvival(s, dt, c) {
  // ── core temperature ──
  const tierFactor = c.shelterTier === 3 ? 0.08 : c.shelterTier === 2 ? 0.17 : 0.27
  let target = c.ambient
  if (c.inShelter) target = 27 + (c.ambient - 27) * tierFactor
  if (c.inWater) target = 24
  else if (c.inCool) target = Math.min(target, 30)

  const goal = Math.max(36.8, target)
  const rate = goal > s.temp ? 0.0013 : 0.0055
  let delta = (goal - s.temp) * rate
  if (c.moving && goal > 37) delta += 0.008
  if (c.inWater) delta -= 0.02
  delta *= c.heatMul
  if (c.hasFan) delta -= 0.05
  s.temp = clamp(s.temp + delta * dt, 34, 46)

  // ── hydration ──
  let wd = 0.33 * (c.moving ? 1.45 : 1) * (1 + Math.max(0, c.ambient - 28) / 46)
  if (c.weather === 'sandstorm' && !c.inShelter) wd *= 1.55
  if (c.weather === 'dryspell') wd *= 1.5
  if (c.weather === 'heatwave') wd *= 1.12
  if (c.inShelter) wd *= 0.78
  if (c.inWater) wd *= 0.45
  if (s.energy < 15) wd *= 1.3
  s.water = clamp(s.water - wd * c.waterMul * dt, 0, s.maxWater)

  // ── energy ──
  if (c.moving) s.energy = clamp(s.energy - 1.15 * dt, 0, 100)
  else s.energy = clamp(s.energy + (s.temp < 39.2 ? 3.4 : 1.4) * dt, 0, 100)

  // ── health ──
  let dmg = 0
  if (s.temp > 40.5) dmg += (s.temp - 40.5) * 1.5
  if (s.temp > 43) dmg += 2.2
  if (s.water <= 0) dmg += 2.4
  if (c.weather === 'sandstorm' && c.exposed) dmg += 1
  if (s.energy <= 0) dmg += 0.4
  if (dmg > 0) s.hp = clamp(s.hp - dmg * dt, 0, 100)
  else if (s.temp < 38.6 && s.water > 30) s.hp = clamp(s.hp + 0.55 * dt, 0, 100)

  return s
}

// Danger level 0..1 — drives the screen vignette.
export function dangerLevel(s) {
  const heat = s.temp > 40.2 ? clamp((s.temp - 40.2) / 4, 0, 1) : 0
  const thirst = s.water < 30 ? clamp((30 - s.water) / 30, 0, 1) : 0
  const hurt = s.hp < 50 ? clamp((50 - s.hp) / 50, 0, 1) : 0
  return Math.max(heat, thirst, hurt)
}

export function causeOfDeath(s, c) {
  if (s.water <= 0.5) return 'Dehydration'
  if (s.temp > 40.5) return 'Heat exhaustion'
  if (c.weather === 'sandstorm') return 'Lost to the sandstorm'
  return 'Exhaustion'
}
