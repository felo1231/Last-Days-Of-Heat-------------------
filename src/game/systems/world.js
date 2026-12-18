// World construction: ground, region decor, resource nodes, creatures.
import { WORLD, ZONES, RESOURCES } from '../data/config'

const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const zone = (id) => ZONES.find((z) => z.id === id)

function inCircle(cx, cy, r) {
  const a = Math.random() * Math.PI * 2
  const d = Math.sqrt(Math.random()) * r
  return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d }
}

export function buildGround(scene) {
  const ground = scene.add.tileSprite(0, 0, WORLD.w, WORLD.h, 'sand_tile').setOrigin(0, 0)
  ground.setDepth(-40)
  ground.setTileScale(0.85)

  // soft dune bands so the open sand is not one flat colour
  for (let i = 0; i < 26; i++) {
    const x = rnd(0, WORLD.w)
    const y = rnd(0, WORLD.h)
    scene.add
      .ellipse(x, y, rnd(320, 900), rnd(120, 300), 0xffe2b0, rand(0.04, 0.1))
      .setDepth(-38)
  }
  // dark wind-scoured streaks
  for (let i = 0; i < 18; i++) {
    const x = rnd(0, WORLD.w)
    const y = rnd(0, WORLD.h)
    scene.add
      .ellipse(x, y, rnd(420, 1100), rnd(70, 160), 0x8a5a2e, 0.07)
      .setDepth(-37)
      .setAngle(rnd(-18, 18))
  }

  for (const z of ZONES) {
    if (!z.r) continue
    scene.add.ellipse(z.x, z.y, z.r * 2.15, z.r * 2.15, z.tint, z.alpha * 0.8).setDepth(-30)
    scene.add.ellipse(z.x, z.y, z.r * 1.55, z.r * 1.55, z.tint, z.alpha * 0.55).setDepth(-29)
    scene.add.ellipse(z.x, z.y, z.r * 0.95, z.r * 0.95, z.tint, z.alpha * 0.45).setDepth(-28)
    scene.add
      .text(z.x, z.y - z.r * 0.86, z.name.toUpperCase(), {
        fontFamily: 'Bebas Neue, sans-serif',
        fontSize: '26px',
        color: '#fff3dd',
      })
      .setOrigin(0.5)
      .setAlpha(0.34)
      .setDepth(-10)
  }

  // the edge of the world — a rock wall, so the map reads as bounded
  const step = 240
  for (let x = step / 2; x < WORLD.w; x += step) {
    scene.add.text(x, 26, '🪨', { fontSize: '34px' }).setOrigin(0.5).setAlpha(0.85).setDepth(-9)
    scene.add.text(x, WORLD.h - 26, '🪨', { fontSize: '34px' }).setOrigin(0.5).setAlpha(0.85).setDepth(-9)
  }
  for (let y = step / 2; y < WORLD.h; y += step) {
    scene.add.text(26, y, '🪨', { fontSize: '34px' }).setOrigin(0.5).setAlpha(0.85).setDepth(-9)
    scene.add.text(WORLD.w - 26, y, '🪨', { fontSize: '34px' }).setOrigin(0.5).setAlpha(0.85).setDepth(-9)
  }
}

function rand(a, b) {
  return a + Math.random() * (b - a)
}

export function decorate(scene) {
  // scattered dead vegetation + boulders across the whole map
  for (let i = 0; i < 110; i++) {
    const x = rnd(120, WORLD.w - 120)
    const y = rnd(120, WORLD.h - 120)
    const glyph = pick(['🌵', '🪨', '🥀', '🦴', '🌾', '🪨', '🦂'])
    scene.add
      .text(x, y, glyph, { fontSize: `${Math.round(rnd(20, 34))}px` })
      .setOrigin(0.5)
      .setAlpha(0.72)
      .setDepth(-12)
  }

  // ── Abandoned Village: half-buried huts ──
  const v = zone('village')
  if (v) {
    for (let i = 0; i < 13; i++) {
      const p = inCircle(v.x, v.y, v.r * 0.84)
      const w = rnd(64, 104)
      const h = rnd(54, 86)
      scene.add.rectangle(p.x, p.y + 6, w, h, 0x2a1a0e, 0.35).setDepth(-22) // shadow side
      scene.add.rectangle(p.x, p.y, w, h, 0x6b4a2e, 1).setStrokeStyle(3, 0x2f1e11).setDepth(-21)
      scene.add.rectangle(p.x, p.y - h / 2, w + 10, 13, 0x8d6038, 1).setStrokeStyle(2, 0x2f1e11).setDepth(-20)
      scene.add.text(p.x, p.y - 2, '🏚️', { fontSize: '24px' }).setOrigin(0.5).setDepth(-19).setAlpha(0.9)
    }
    // watchtower landmark
    scene.add.rectangle(v.x, v.y - v.r * 0.5, 46, 96, 0x5b3f27, 1).setStrokeStyle(3, 0x2f1e11).setDepth(-18)
    scene.add.text(v.x, v.y - v.r * 0.5, '🗼', { fontSize: '34px' }).setOrigin(0.5).setDepth(-17)
    scene.add.text(v.x, v.y - v.r * 0.5 - 64, 'برج المراقبة', {
      fontFamily: 'Bebas Neue, sans-serif', fontSize: '18px', color: '#ffe2b0',
    }).setOrigin(0.5).setDepth(-17).setAlpha(0.6)
  }

  // ── Rocky Canyon: tight rock clusters ──
  const c = zone('canyon')
  if (c) {
    for (let i = 0; i < 26; i++) {
      const p = inCircle(c.x, c.y, c.r * 0.9)
      const s = rnd(0.8, 1.9)
      scene.add
        .text(p.x, p.y, '🪨', { fontSize: `${Math.round(30 * s)}px` })
        .setOrigin(0.5)
        .setDepth(-14)
        .setAlpha(0.95)
    }
    // a wrecked hauler
    scene.add.rectangle(c.x + 40, c.y + c.r * 0.4, 120, 56, 0x6b3f24, 1).setStrokeStyle(3, 0x2a1a0e).setDepth(-15)
    scene.add.text(c.x + 40, c.y + c.r * 0.4, '🚚', { fontSize: '34px' }).setOrigin(0.5).setDepth(-14)
  }

  // ── Solar Power Station: panel arrays ──
  const s = zone('solar')
  if (s) {
    for (let row = -1; row <= 1; row++) {
      for (let col = -2; col <= 2; col++) {
        const x = s.x + col * 120
        const y = s.y + row * 96
        scene.add.rectangle(x, y + 4, 92, 46, 0x1d2630, 1).setStrokeStyle(2, 0x6f8899).setDepth(-18)
        scene.add.rectangle(x, y + 4, 82, 38, 0x2f6f8d, 1).setDepth(-17)
        scene.add.rectangle(x, y + 4, 82, 10, 0x8fd6ee, 0.55).setDepth(-16)
      }
    }
    scene.add.rectangle(s.x, s.y - 200, 200, 20, 0x3d3d3d, 1).setDepth(-15)
    scene.add.text(s.x, s.y - 200, '⚡ SOLAR ARRAY', { fontFamily: 'Bebas Neue, sans-serif', fontSize: '20px', color: '#ffe9a3' })
      .setOrigin(0.5).setDepth(-14).setAlpha(0.8)
  }

  // ── Forgotten Oasis: the one water source ──
  const o = zone('oasis')
  if (o) {
    scene.add.ellipse(o.x, o.y, o.r * 1.25, o.r * 0.95, 0x0d3b4a, 0.55).setDepth(-18)
    scene.add.ellipse(o.x, o.y, o.r * 1.1, o.r * 0.82, 0x2e8fa8, 0.9).setDepth(-17)
    scene.add.ellipse(o.x - 30, o.y - 26, o.r * 0.55, o.r * 0.34, 0x62cade, 0.45).setDepth(-16)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      scene.add
        .text(o.x + Math.cos(a) * o.r * 0.72, o.y + Math.sin(a) * o.r * 0.6, '🌴', { fontSize: '44px' })
        .setOrigin(0.5)
        .setDepth(-13)
    }
  }

  // ── Underground Shelter: bunker door in the sand ──
  const b = zone('bunker')
  if (b) {
    scene.add.rectangle(b.x, b.y, b.r * 1.5, b.r * 1.5, 0x120c07, 0.35).setDepth(-18)
    scene.add.rectangle(b.x, b.y, 180, 130, 0x4a3c2c, 1).setStrokeStyle(4, 0x8a7454).setDepth(-16)
    scene.add.rectangle(b.x, b.y + 10, 96, 84, 0x1b120a, 1).setStrokeStyle(2, 0x9c8258).setDepth(-15)
    scene.add.text(b.x, b.y + 10, '⚙️', { fontSize: '34px' }).setOrigin(0.5).setDepth(-14)
    scene.add.text(b.x, b.y - 96, 'SHELTER 7', {
      fontFamily: 'Bebas Neue, sans-serif', fontSize: '26px', color: '#ffe2b0',
    }).setOrigin(0.5).setDepth(-13).setAlpha(0.85)
  }
}

function makeNode(scene, x, y, type) {
  const res = RESOURCES[type]
  const glow = scene.add.circle(x, y, 18, res.color, 0.22).setDepth(-8)
  const ring = scene.add.circle(x, y, 18).setStrokeStyle(2, res.color, 0.55).setDepth(-8)
  const icon = scene.add.text(x, y, res.emoji, { fontSize: '24px' }).setOrigin(0.5).setDepth(-7)
  const bob = scene.tweens.add({
    targets: [icon, glow, ring],
    y: y - 6,
    duration: 1200 + Math.random() * 900,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
    delay: Math.random() * 800,
  })
  return { x, y, type, glow, ring, icon, bob, alive: true, respawnAt: 0 }
}

// A cache another survivor left behind — richer than a normal node.
export function makeCacheNode(scene, x, y, loot, owner) {
  const res = RESOURCES.cache
  const glow = scene.add.circle(x, y, 26, 0x8ff0d8, 0.26).setDepth(-8)
  const ring = scene.add.circle(x, y, 22).setStrokeStyle(2, 0x8ff0d8, 0.8).setDepth(-8)
  const icon = scene.add.text(x, y, '📦', { fontSize: '28px' }).setOrigin(0.5).setDepth(-7)
  scene.tweens.add({
    targets: ring,
    scale: 1.4,
    alpha: 0.15,
    duration: 1100,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  })
  const bob = scene.tweens.add({
    targets: [icon, glow],
    y: y - 5,
    duration: 1300,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  })
  scene.add
    .text(x, y + 26, owner ? `${String(owner).slice(0, 14)}'s cache` : 'a survivor cache', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '10px',
      color: '#b8f5e6',
    })
    .setOrigin(0.5)
    .setAlpha(0.65)
    .setDepth(-7)

  return { x, y, type: 'cache', loot: loot || null, glow, ring, icon, bob, alive: true, respawnAt: Infinity }
}

export function spawnNodes(scene) {
  const nodes = []
  for (const z of ZONES) {
    if (!z.r) continue
    const count = z.water ? 14 : 18
    for (let i = 0; i < count; i++) {
      const p = inCircle(z.x, z.y, z.r * 0.88)
      nodes.push(makeNode(scene, p.x, p.y, z.loot[i % z.loot.length]))
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = rnd(160, WORLD.w - 160)
    const y = rnd(160, WORLD.h - 160)
    nodes.push(makeNode(scene, x, y, pick(['wood', 'metal', 'fabric', 'water', 'food'])))
  }
  return nodes
}

export function nodeCollected(node, now) {
  node.alive = false
  node.respawnAt = node.type === 'cache' ? Infinity : now + 24000
  node.bob.pause()
  node.icon.setVisible(false)
  node.glow.setVisible(false)
  node.ring.setVisible(false)
}

export function nodeRespawn(node) {
  node.alive = true
  node.bob.resume()
  node.icon.setVisible(true)
  node.glow.setVisible(true)
  node.ring.setVisible(true)
}

function makeEnemy(scene, x, y, kind) {
  const key = kind === 'vulture' ? 'vulture_fly' : kind === 'dustdevil' ? 'dust_devil_spin' : 'scorpion_walk'
  const spr = scene.add.sprite(x, y, key).setDepth(6)
  if (kind === 'dustdevil') spr.setAlpha(0.92)
  spr.play(key)
  return {
    kind,
    spr,
    tx: x,
    ty: y,
    timer: Math.random() * 2,
    speed: kind === 'vulture' ? 74 : 46,
    homeX: x,
    homeY: y,
    life: null,
  }
}

export function spawnDustDevil(scene, x, y, life = 14) {
  const e = makeEnemy(scene, x, y, 'dustdevil')
  e.life = life
  return e
}

export function spawnEnemies(scene) {
  const list = []
  for (const z of ZONES) {
    if (!z.r) continue
    for (let i = 0; i < (z.enemies || 0); i++) {
      const p = inCircle(z.x, z.y, z.r * 0.8)
      list.push(makeEnemy(scene, p.x, p.y, z.id === 'village' ? 'vulture' : 'scorpion'))
    }
  }
  for (let i = 0; i < 8; i++) {
    list.push(makeEnemy(scene, rnd(300, WORLD.w - 300), rnd(300, WORLD.h - 300), Math.random() < 0.3 ? 'vulture' : 'scorpion'))
  }
  return list
}
