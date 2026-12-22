import Phaser from 'phaser'
import { EventBus } from '../../lib/game'
import {
  WORLD, DAY_LENGTH, ZONES, RESOURCES, RECIPES, SHELTER,
  OBJECTIVES, rankFor, WEATHER, DROP,
} from '../data/config'
import { playableRoster } from '../data/roster'
import { addCoins, addGifts, track } from '../../lib/economy'
import { isEventDay } from '../../game/data/events'
import { ambientTemp, createStats, stepSurvival, causeOfDeath, sunAt, dangerLevel, clamp } from '../systems/survival'
import {
  buildGround, decorate, spawnNodes, spawnEnemies, spawnDustDevil,
  makeCacheNode, nodeCollected, nodeRespawn,
} from '../systems/world'
import { sfx } from '../systems/audio'
import { readName, saveName, saveRun } from '../../lib/ledger'

const BASE_SPEED = 210
const START = { x: 1800, y: 1800 }
const BEST_KEY = 'scorchquest.best'

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('play')
  }

  init(data) {
    if (data && typeof data.hero === 'number') this.heroIndex = data.hero
    if (this.heroIndex == null) this.heroIndex = 0
  }

  create() {
    const W = this.scale.width
    const H = this.scale.height

    const roster = playableRoster()
    this.hero = roster[Math.min(this.heroIndex, roster.length - 1)] || roster[0]
    this.stats = createStats()
    this.inv = { water: 2, wood: 1, metal: 0, fabric: 1, food: 2, tech: 0 }
    // veteran carry-over: every 1500 best score adds a starting bottle (max 3)
    this.vetWater = 0
    try {
      this.vetWater = Math.min(3, Math.floor((Number(localStorage.getItem(BEST_KEY) || 0) || 0) / 1500))
    } catch {
      this.vetWater = 0
    }
    this.inv.water += this.vetWater
    this.gear = { vest: false, fan: false, pack: false, collector: false }
    this.shelter = { tier: 0, x: 0, y: 0, radius: 0 }
    this.timeOfDay = 0.22
    this.day = 1
    this.weather = 'clear'
    this.nextWeather = 74
    this.weatherLeft = 0
    this.elapsed = 0
    this.gathered = 0
    this.crafted = 0
    this.dropsOpened = 0
    this.storms = 0
    this.heatwaves = 0
    this.resGained = { water: 0, wood: 0, metal: 0, fabric: 0, food: 0, tech: 0 }
    this.resourceTotal = 0
    this.bonus = 0
    this.zonesSeen = new Set(['desert'])
    this.dead = false
    this.paused = false
    this.moveTarget = null
    this.hurtCd = 0
    this.condenseTimer = 0
    this.hudTimer = 0
    this.score = 0
    this.lastScore = -1
    this.inShelter = false
    this.inOasis = false
    this.brokenGear = null
    this.breakTimer = 108 + Math.random() * 60
    this.objIndex = 0
    this.objProgress = 0
    this.drops = []
    this.dropTimer = DROP.first + Math.random() * 20
    this.sharedCaches = null
    this.cacheSpawned = false
    this.exitSaved = false
    this.registry.set('running', true)

    this.cameras.main.setBounds(0, 0, WORLD.w, WORLD.h)
    this.cameras.main.setBackgroundColor('#d4a05c')
    this.cameras.main.fadeIn(420, 30, 14, 4)

    buildGround(this)
    decorate(this)
    this.nodes = spawnNodes(this)
    this.enemies = spawnEnemies(this)

    this.shelterG = this.add.graphics().setDepth(3)
    this.shelterIcon = this.add.text(0, 0, '', { fontSize: '40px' }).setOrigin(0.5).setDepth(4).setVisible(false)

    this.shadow = this.add.ellipse(START.x, START.y + 26, 48, 16, 0x000000, 0.3).setDepth(9)
    this.player = this.add.sprite(START.x, START.y, this.hero.idle).setDepth(10)
    if (this.hero.tint) this.player.setTint(this.hero.tint)
    this.player.play(this.hero.idle)
    this.cameras.main.startFollow(this.player, true, 0.11, 0.11)

    this.setupOverlays(W, H)
    this.setupInput()

    this.scale.on('resize', this.layoutOverlays, this)
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layoutOverlays, this)
      this.moveTarget = null
    })

    EventBus.emit('scene-ready', this)
    EventBus.emit('mode', 'play')
    this.time.delayedCall(2800, () => EventBus.emit('eco-tip', { tag: 'start' }))
    EventBus.emit('notice', {
      text: this.vetWater
        ? `${this.hero.name} steps in — veteran kit: +${this.vetWater} water`
        : `${this.hero.name} steps into the sun. Find water.`,
      tone: 'info',
    })
    this.time.delayedCall(700, () => this.showMessage('TAP OR DRAG TO WALK', 2200))
    this.emitHud()

    if (this.sharedCaches && this.sharedCaches.length) this.setSharedCaches(this.sharedCaches)
  }

  // ── overlays: night, glare, heat shimmer, sandstorm, drifting dust ──
  setupOverlays(W, H) {
    this.nightRect = this.add.rectangle(0, 0, W, H, 0x071228, 0).setOrigin(0).setScrollFactor(0).setDepth(800)
    this.glareRect = this.add.rectangle(0, 0, W, H, 0xffa33d, 0).setOrigin(0).setScrollFactor(0).setDepth(801)
    this.stormRect = this.add.rectangle(0, 0, W, H, 0xb87a3c, 0).setOrigin(0).setScrollFactor(0).setDepth(802)

    // the sun hangs over the top-right of the view, burning brighter toward noon
    this.sunHalo = this.add.circle(0, 0, 250, 0xffcf8a, 0.18).setScrollFactor(0).setDepth(778).setBlendMode(Phaser.BlendModes.ADD)
    this.sunCore = this.add.circle(0, 0, 92, 0xfff4d6, 0.5).setScrollFactor(0).setDepth(779).setBlendMode(Phaser.BlendModes.ADD)

    this.shimmer = []
    for (let i = 0; i < 12; i++) {
      const e = this.add
        .ellipse(Math.random() * W, H - Math.random() * H, 90 + Math.random() * 130, 16, 0xffe3b0, 0.05)
        .setScrollFactor(0)
        .setDepth(790)
      this.shimmer.push(e)
      this.tweens.add({
        targets: e,
        y: e.y - 120,
        alpha: 0,
        duration: 3200 + Math.random() * 2600,
        delay: Math.random() * 3000,
        repeat: -1,
        onRepeat: () => {
          e.y = this.scale.height + 20
          e.alpha = 0.07
        },
      })
    }

    // always-drifting dust motes — the air is never still
    this.motes = []
    for (let i = 0; i < 22; i++) {
      const m = this.add
        .circle(Math.random() * W, Math.random() * H, 1.4 + Math.random() * 1.6, 0xffe9c4, 0.25)
        .setScrollFactor(0)
        .setDepth(791)
      this.motes.push({ obj: m, vx: 18 + Math.random() * 40, vy: -6 + Math.random() * 12 })
    }

    this.streaks = []
    for (let i = 0; i < 46; i++) {
      const s = this.add
        .rectangle(Math.random() * W, Math.random() * H, 26 + Math.random() * 40, 3, 0xffdca8, 0.5)
        .setScrollFactor(0)
        .setDepth(803)
        .setVisible(false)
      this.streaks.push({ obj: s, speed: 420 + Math.random() * 520 })
    }

    this.layoutOverlays()
  }

  layoutOverlays() {
    const W = this.scale.width
    const H = this.scale.height
    if (!this.nightRect) return
    this.nightRect.setSize(W, H)
    this.glareRect.setSize(W, H)
    this.stormRect.setSize(W, H)
    this.moveTarget = null
    if (this.cameras && this.cameras.main) {
      this.cameras.main.setSize(W, H)
      if (this.player) this.cameras.main.startFollow(this.player, true, 0.11, 0.11)
    }
    try { this.input?.keyboard?.resetKeys?.() } catch { /* ignore */ }
    if (this.sunHalo) {
      this.sunHalo.setPosition(W * 0.86, -H * 0.06)
      this.sunCore.setPosition(W * 0.86, -H * 0.06)
    }
  }

  setupInput() {
    this.input.on('pointerdown', (p) => {
      if (this.paused || this.dead) return
      this.moveTarget = { x: p.worldX, y: p.worldY }
    })
    this.input.on('pointermove', (p) => {
      if (this.paused || this.dead) return
      if (p.isDown) this.moveTarget = { x: p.worldX, y: p.worldY }
    })
    this.cursors = this.input.keyboard ? this.input.keyboard.createCursorKeys() : null
    this.wasd = this.input.keyboard ? this.input.keyboard.addKeys('W,A,S,D') : null
  }

  zoneAt(x, y) {
    let best = ZONES[0]
    let bestD = Infinity
    for (const z of ZONES) {
      if (!z.r) continue
      const d = Phaser.Math.Distance.Between(x, y, z.x, z.y)
      if (d < z.r && d < bestD) {
        bestD = d
        best = z
      }
    }
    return best
  }

  gearOn(id) {
    return !!this.gear[id] && this.brokenGear !== id
  }

  update(_time, delta) {
    const dt = Math.min(0.06, delta / 1000)
    if (this.dead || this.paused) return

    this.elapsed += dt
    this.timeOfDay += dt / DAY_LENGTH
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1
      this.day += 1
      track('surviveDay', 1)
      EventBus.emit('notice', { text: `اليوم ${this.day} — الشمس ترتفع من جديد`, tone: 'info' })
      if (this.day === 1 || this.day % 2 === 0) EventBus.emit('eco-tip', { tag: 'day' })
      this.showMessage(`DAY ${this.day}`, 1600)
    }

    this.updateWeather(dt)
    this.updatePlayer(dt)

    const zone = this.zoneAt(this.player.x, this.player.y)
    if (!this.zonesSeen.has(zone.id)) {
      this.zonesSeen.add(zone.id)
      track('zones', 1)
      EventBus.emit('notice', { text: `اكتُشفت: ${zone.name}`, tone: 'good' })
      if (zone.id === 'oasis') EventBus.emit('eco-tip', { tag: 'oasis' })
      else if (zone.id === 'solar') EventBus.emit('eco-tip', { tag: 'solar' })
      else if (zone.water) EventBus.emit('eco-tip', { tag: 'water' })
      this.showMessage(zone.name, 1400)
      this.particleBurst(this.player.x, this.player.y, { count: 16, tint: [0xffcf87] })
      sfx('pickup', 0.4)
    }

    const shelterDist = this.shelter.tier
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.shelter.x, this.shelter.y)
      : Infinity
    this.inShelter = shelterDist < this.shelter.radius
    this.inOasis =
      zone.id === 'oasis' &&
      Phaser.Math.Distance.Between(this.player.x, this.player.y, zone.x, zone.y) < zone.r * 0.5

    const ambient = ambientTemp(this.timeOfDay, zone.heat, this.weather)
    stepSurvival(this.stats, dt, {
      ambient,
      inShelter: this.inShelter,
      inWater: this.inOasis,
      inCool: !!zone.cool,
      shelterTier: this.shelter.tier,
      moving: this.isMoving,
      weather: this.weather,
      exposed: !this.inShelter,
      heatMul: this.hero.heatMul * (this.gearOn('vest') ? 0.7 : 1),
      waterMul: this.hero.waterMul,
      hasFan: this.gearOn('fan'),
    })

    if (this.inOasis) this.stats.water = clamp(this.stats.water + 16 * dt, 0, this.stats.maxWater)
    if (this.gearOn('collector')) {
      this.condenseTimer += dt
      if (this.condenseTimer > 22) {
        this.condenseTimer = 0
        if (this.inv.water < 8) this.inv.water += 1
        this.floatingText(this.player.x, this.player.y - 40, '+1 water', '#7fe0ff')
        EventBus.emit('inv', { ...this.inv })
      }
    }

    this.collectNearby()
    this.updateDrops(dt)
    this.updateEnemies(dt)
    this.updateBreakdown(dt)
    this.updateOverlays(dt, ambient)
    this.tickObjectives()

    this.hurtCd = Math.max(0, this.hurtCd - dt)
    this.hudTimer += dt
    this.score = this.computeScore()
    if (this.hudTimer > 0.14) {
      this.hudTimer = 0
      this.emitHud()
      if (this.score !== this.lastScore) {
        this.lastScore = this.score
        EventBus.emit('score-update', this.score)
      }
    }

    if (this.stats.hp <= 0) this.die(zone)
  }

  // ── weather ──
  updateWeather(dt) {
    if (this.weather === 'clear') {
      this.nextWeather -= dt
      if (this.nextWeather <= 0) this.startWeather()
    } else {
      this.weatherLeft -= dt
      if (this.weatherLeft <= 0) this.endWeather()
    }
  }

  startWeather() {
    const hot = sunAt(this.timeOfDay) > 0.38
    const roll = Math.random()
    if (hot) this.weather = roll < 0.48 ? 'heatwave' : 'sandstorm'
    else this.weather = roll < 0.55 ? 'sandstorm' : 'dryspell'

    this.weatherLeft = 24 + Math.random() * 18
    sfx('alert', 0.4)
    if (this.weather === 'heatwave') {
      this.heatwaves = (this.heatwaves || 0) + 1
      EventBus.emit('notice', { text: 'موجة حر — ابحث عن ظل. 🌡️', tone: 'bad' })
      EventBus.emit('eco-tip', { tag: 'heatwave' })
      this.cameras.main.flash(260, 255, 140, 60)
      this.spawnDevils(1)
    } else if (this.weather === 'sandstorm') {
      EventBus.emit('notice', { text: 'عاصفة رملية — الرؤية تسوء. احتمِ الآن. 🌪️', tone: 'bad' })
      EventBus.emit('eco-tip', { tag: 'sandstorm' })
      EventBus.emit('eco-tip', { tag: 'sandstorm' })
      this.cameras.main.shake(500, 0.008)
      this.spawnDevils(2)
    } else {
      EventBus.emit('notice', { text: 'جفاف — الآبار بطعم الغبار. العطش يرتفع. 💧', tone: 'bad' })
      EventBus.emit('eco-tip', { tag: 'dryspell' })
      this.cameras.main.flash(220, 180, 120, 40)
    }
  }

  endWeather() {
    const wasStorm = this.weather === 'sandstorm'
    this.weather = 'clear'
    this.nextWeather = 62 + Math.random() * 46
    if (wasStorm) {
      this.storms += 1
      EventBus.emit('notice', { text: 'صمدت أمام العاصفة الرملية.', tone: 'good' })
    } else {
      EventBus.emit('notice', { text: 'هدأ الريح. السماء صافية مجدداً.', tone: 'good' })
    }
  }

  spawnDevils(n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const d = 380 + Math.random() * 220
      const x = clamp(this.player.x + Math.cos(a) * d, 100, WORLD.w - 100)
      const y = clamp(this.player.y + Math.sin(a) * d, 100, WORLD.h - 100)
      this.enemies.push(spawnDustDevil(this, x, y, 16 + Math.random() * 8))
    }
  }

  // ── movement ──
  updatePlayer(dt) {
    let ax = 0
    let ay = 0
    const k = this.cursors
    const w = this.wasd
    if (k) {
      if (k.left.isDown) ax -= 1
      if (k.right.isDown) ax += 1
      if (k.up.isDown) ay -= 1
      if (k.down.isDown) ay += 1
    }
    if (w) {
      if (w.A.isDown) ax -= 1
      if (w.D.isDown) ax += 1
      if (w.W.isDown) ay -= 1
      if (w.S.isDown) ay += 1
    }

    let vx = 0
    let vy = 0
    if (ax || ay) {
      this.moveTarget = null
      const len = Math.hypot(ax, ay) || 1
      vx = ax / len
      vy = ay / len
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.x
      const dy = this.moveTarget.y - this.player.y
      const d = Math.hypot(dx, dy)
      if (d > 12) {
        vx = dx / d
        vy = dy / d
      } else {
        this.moveTarget = null
      }
    }

    const moving = vx !== 0 || vy !== 0
    this.isMoving = moving
    const hot = this.stats.temp > 40.8 ? 0.82 : 1
    const sp =
      BASE_SPEED * this.hero.speed * (this.stats.energy < 12 ? 0.6 : 1) * hot * (this.inShelter ? 0.95 : 1)

    if (moving) {
      this.player.x = clamp(this.player.x + vx * sp * dt, 40, WORLD.w - 40)
      this.player.y = clamp(this.player.y + vy * sp * dt, 40, WORLD.h - 40)
      if (Math.abs(vx) > 0.08) this.player.setFlipX(vx < 0)
    }

    const key = moving ? this.hero.run : this.hero.idle
    if (!this.player.anims.currentAnim || this.player.anims.currentAnim.key !== key) this.player.play(key, true)

    this.player.setDepth(10 + (this.player.y / WORLD.h) * 4)
    this.shadow.setPosition(this.player.x, this.player.y + 26)

    if (this.stats.temp > 41.5 && moving && Math.random() < 0.02) {
      this.cameras.main.shake(90, 0.002)
    }
  }

  // ── nodes + drops ──
  collectNearby() {
    const now = this.time.now
    for (const node of this.nodes) {
      if (!node.alive) {
        if (node.respawnAt && now > node.respawnAt) nodeRespawn(node)
        continue
      }
      if (Phaser.Math.Distance.Between(node.x, node.y, this.player.x, this.player.y) > 42) continue

      if (node.type === 'cache') {
        const loot = node.loot && typeof node.loot === 'object' ? node.loot : { water: 1, food: 1, metal: 2 }
        const gained = []
        for (const [k, v] of Object.entries(loot)) {
          const n = Math.max(0, Math.round(Number(v) || 0))
          if (!n) continue
          this.inv[k] = (this.inv[k] || 0) + n
          this.gathered += 1
          gained.push(`${RESOURCES[k] ? RESOURCES[k].emoji : '•'}${n}`)
        }
        nodeCollected(node, now)
        this.floatingText(node.x, node.y - 16, '+supplies', '#8ff0d8')
        this.particleBurst(node.x, node.y, { count: 14, tint: [0x8ff0d8, 0xffd479], speed: 120, lifespan: 520 })
        EventBus.emit('notice', { text: `Survivor cache: ${gained.join(' ') || 'emptied'}`, tone: 'good' })
        EventBus.emit('inv', { ...this.inv })
        sfx('pickup', 0.5)
        continue
      }

      const amount = Math.max(1, Math.round(1 * this.hero.gather))
      this.gainResource(node.type, amount)
      this.gathered += 1
      track('gather', amount)
      this.maybeCoinDrop(node.x, node.y)
      nodeCollected(node, now)
      const res = RESOURCES[node.type]
      this.floatingText(node.x, node.y - 16, `+${amount} ${res.label}`, `#${res.color.toString(16).padStart(6, '0')}`)
      this.particleBurst(node.x, node.y, { count: 8, tint: [res.color], speed: 90, lifespan: 420 })
      EventBus.emit('inv', { ...this.inv })
      sfx('pickup', 0.3)
      if (node.type === 'water') this.showMessage('Water found', 900)
    }
  }

  spawnDrop() {
    const a = Math.random() * Math.PI * 2
    const d = 520 + Math.random() * 420
    const x = clamp(this.player.x + Math.cos(a) * d, 140, WORLD.w - 140)
    const y = clamp(this.player.y + Math.sin(a) * d, 140, WORLD.h - 140)
    const glow = this.add.circle(x, y, 40, 0x8ff0d8, 0.14).setDepth(4)
    const ring = this.add.circle(x, y, 28).setStrokeStyle(2, 0x8ff0d8, 0.7).setDepth(4)
    const icon = this.add.text(x, y, '📦', { fontSize: '30px' }).setOrigin(0.5).setDepth(5)
    const pulse = this.tweens.add({
      targets: ring,
      scale: 1.4,
      alpha: 0.15,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    })
    this.drops.push({ x, y, glow, ring, icon, pulse, life: DROP.life })
    EventBus.emit('notice', { text: 'A supply crate just fell nearby. Grab it fast.', tone: 'info' })
    sfx('alert', 0.25)
  }

  updateDrops(dt) {
    this.dropTimer -= dt
    if (this.dropTimer <= 0 && this.drops.length === 0) {
      this.dropTimer = DROP.gap + Math.random() * 40
      this.spawnDrop()
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.life -= dt
      if (d.life <= 0) {
        this.tweens.killTweensOf(d.ring)
        d.glow.destroy()
        d.ring.destroy()
        d.icon.destroy()
        this.drops.splice(i, 1)
        continue
      }
      if (Phaser.Math.Distance.Between(d.x, d.y, this.player.x, this.player.y) < 46) {
        const pool = ['water', 'food', 'metal', 'fabric', 'tech']
        const got = { water: 1 + (Math.random() < 0.5 ? 1 : 0) }
        for (let n = 0; n < 2; n++) {
          const k = pool[Math.floor(Math.random() * pool.length)]
          got[k] = (got[k] || 0) + 1
        }
        for (const [k, v] of Object.entries(got)) this.gainResource(k, v)
        this.dropsOpened += 1
        this.gathered += 2
        track('drops', 1)
        this.maybeCoinDrop(d.x, d.y, true)
        if (Math.random() < 0.12) {
          addGifts(1)
          EventBus.emit('notice', { text: '🎁 الصندوق احتوى على صندوق هدية! (المتجر)', tone: 'good' })
        }
        this.tweens.killTweensOf(d.ring)
        d.glow.destroy()
        d.ring.destroy()
        d.icon.destroy()
        this.drops.splice(i, 1)
        this.particleBurst(this.player.x, this.player.y, { count: 22, tint: [0x8ff0d8, 0xfff0c0], speed: 160 })
        this.floatingText(this.player.x, this.player.y - 44, 'SUPPLY CRATE', '#8ff0d8')
        EventBus.emit('inv', { ...this.inv })
        sfx('craft', 0.4)
      }
    }
  }

  // ── creatures ──
  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      if (e.life != null) {
        e.life -= dt
        if (e.life <= 0) {
          e.spr.destroy()
          this.enemies.splice(i, 1)
          continue
        }
      }

      e.timer -= dt
      const dist = Phaser.Math.Distance.Between(e.spr.x, e.spr.y, this.player.x, this.player.y)
      const aggro = e.kind === 'dustdevil' ? 520 : 300
      if (dist < aggro) {
        e.tx = this.player.x
        e.ty = this.player.y
        e.speed = e.kind === 'vulture' ? 158 : e.kind === 'dustdevil' ? 148 : 112
      } else {
        if (e.timer <= 0) {
          e.timer = 2 + Math.random() * 2.5
          const a = Math.random() * Math.PI * 2
          e.tx = clamp(e.spr.x + Math.cos(a) * 190, 80, WORLD.w - 80)
          e.ty = clamp(e.spr.y + Math.sin(a) * 190, 80, WORLD.h - 80)
        }
        e.speed = e.kind === 'vulture' ? 76 : e.kind === 'dustdevil' ? 88 : 46
      }

      const dx = e.tx - e.spr.x
      const dy = e.ty - e.spr.y
      const d = Math.hypot(dx, dy) || 1
      e.spr.x = clamp(e.spr.x + (dx / d) * e.speed * dt, 60, WORLD.w - 60)
      e.spr.y = clamp(e.spr.y + (dy / d) * e.speed * dt, 60, WORLD.h - 60)
      e.spr.setFlipX(dx < 0)
      if (e.kind === 'dustdevil') e.spr.rotation += dt * 2.4

      const reach = e.kind === 'dustdevil' ? 44 : 36
      if (dist < reach && this.hurtCd <= 0) {
        this.hurt(e.kind === 'vulture' ? 9 : e.kind === 'dustdevil' ? 6 : 7, e.kind)
        if (e.kind === 'dustdevil') this.stats.water = clamp(this.stats.water - 3, 0, this.stats.maxWater)
      }
    }
  }

  hurt(amount, source) {
    this.stats.hp = clamp(this.stats.hp - amount, 0, 100)
    this.hurtCd = 1.15
    this.player.setTint(0xff6a4a)
    this.time.delayedCall(180, () => {
      if (this.player && this.player.active) this.player.clearTint()
    })
    this.cameras.main.shake(180, 0.01)
    this.floatingText(this.player.x, this.player.y - 44, `-${Math.round(amount)}`, '#ff6a4a')
    if (source) {
      const text =
        source === 'vulture'
          ? 'A vulture rakes you!'
          : source === 'dustdevil'
            ? 'A dust devil tears through you!'
            : 'Scorpion sting!'
      EventBus.emit('notice', { text, tone: 'bad' })
    }
  }

  // ── equipment breakdowns ──
  updateBreakdown(dt) {
    if (this.brokenGear) return
    const owned = Object.keys(this.gear).filter((k) => this.gear[k])
    if (!owned.length) return
    this.breakTimer -= dt
    if (this.breakTimer > 0) return
    this.breakTimer = 96 + Math.random() * 70
    const id = owned[Math.floor(Math.random() * owned.length)]
    this.brokenGear = id
    const rec = RECIPES.find((r) => r.id === id)
    EventBus.emit('notice', {
      text: `${rec ? rec.name : 'Gear'} broke down — 2 scrap to repair`,
      tone: 'bad',
    })
    sfx('alert', 0.35)
  }

  // ── objectives ──
  // Dune coins drop from gathering; triple during the Gold Fever event window.
  maybeCoinDrop(x, y, rich = false) {
    const chance = rich ? 0.75 : 0.28
    if (Math.random() > chance) return
    const n = isEventDay() ? 3 : 1
    addCoins(n)
    this.floatingText(x, y - 34, `+${n} 🪙`, '#FFC94D')
    sfx('pickup', 0.25)
  }

  gainResource(type, amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0))
    if (!n || !type) return
    this.inv[type] = (this.inv[type] || 0) + n
    if (this.resGained[type] !== undefined) this.resGained[type] += n
    this.resourceTotal += n
  }

  runSnapshot() {
    return {
      gathered: this.gathered,
      crafted: this.crafted,
      tier: this.shelter.tier,
      zones: this.zonesSeen.size,
      day: this.day,
      gearCount: Object.keys(this.gear).filter((k) => this.gear[k]).length,
      storms: this.storms,
      heatwaves: this.heatwaves,
      drops: this.dropsOpened,
      oasisSeen: this.zonesSeen.has('oasis') ? 1 : 0,
      villageSeen: this.zonesSeen.has('village') ? 1 : 0,
      canyonSeen: this.zonesSeen.has('canyon') ? 1 : 0,
      solarSeen: this.zonesSeen.has('solar') ? 1 : 0,
      bunkerSeen: this.zonesSeen.has('bunker') ? 1 : 0,
      resWater: this.resGained.water || 0,
      resWood: this.resGained.wood || 0,
      resMetal: this.resGained.metal || 0,
      resFabric: this.resGained.fabric || 0,
      resFood: this.resGained.food || 0,
      resTech: this.resGained.tech || 0,
      resourceTotal: this.resourceTotal || 0,
    }
  }

  tickObjectives() {
    const obj = OBJECTIVES[this.objIndex]
    if (!obj) return
    const run = this.runSnapshot()
    this.objProgress = Math.min(obj.target, run[obj.field] || 0)
    if (this.objProgress < obj.target) return

    const reward = obj.reward || {}
    for (const [k, v] of Object.entries(reward.items || {})) this.inv[k] = (this.inv[k] || 0) + v
    this.bonus += reward.score || 0
    this.objIndex += 1
    this.objProgress = 0
    EventBus.emit('notice', { text: `Objective clear: ${obj.label}  +${reward.score || 0}`, tone: 'good' })
    EventBus.emit('inv', { ...this.inv })
    this.particleBurst(this.player.x, this.player.y, { count: 20, tint: [0xffd479, 0x8ff0d8] })
    this.showMessage('OBJECTIVE CLEAR', 1200)
    sfx('craft', 0.5)
  }

  // ── atmosphere ──
  updateOverlays(dt, ambient) {
    const sun = sunAt(this.timeOfDay)
    const night = clamp(1 - sun * 2.3, 0, 1)
    this.nightRect.setAlpha(night * 0.74)
    this.glareRect.setAlpha(clamp((sun - 0.62) / 0.38, 0, 1) * 0.15)

    const storm = this.weather === 'sandstorm'
    const dry = this.weather === 'dryspell'
    this.stormRect.setAlpha(storm ? 0.22 + Math.sin(this.elapsed * 2.2) * 0.05 : dry ? 0.08 : 0)

    const W = this.scale.width
    const H = this.scale.height

    for (const s of this.streaks) {
      if (!storm) {
        s.obj.setVisible(false)
        continue
      }
      s.obj.setVisible(true)
      s.obj.x += s.speed * dt
      s.obj.y += 40 * dt
      if (s.obj.x > W + 60) {
        s.obj.x = -80
        s.obj.y = Math.random() * H
      }
      if (s.obj.y > H) s.obj.y = 0
    }

    for (const m of this.motes) {
      m.obj.x += m.vx * dt
      m.obj.y += m.vy * dt
      if (m.obj.x > W + 10) m.obj.x = -10
      if (m.obj.y < -10) m.obj.y = H + 10
      if (m.obj.y > H + 10) m.obj.y = -10
      m.obj.setAlpha(storm ? 0.5 : 0.22)
    }

    for (const e of this.shimmer) e.setVisible(sun > 0.25)

    const haze = storm ? 0.35 : 1
    this.sunHalo.setAlpha(0.06 + sun * 0.26 * haze)
    this.sunCore.setAlpha(0.1 + sun * 0.6 * haze)

    // base desert wash (Egyptian sand)
    this.cameras.main.setBackgroundColor(
      Phaser.Display.Color.GetColor(
        Math.round(60 + sun * 150),
        Math.round(40 + sun * 90),
        Math.round(28 + sun * 40),
      ),
    )
    if (dry) this.cameras.main.setBackgroundColor(0xe0b06a)
    void ambient
  }

  computeScore() {
    return Math.floor(
      this.elapsed * 1 +
        this.gathered * 3 +
        (this.resourceTotal || 0) * 2 +
        this.crafted * 18 +
        this.zonesSeen.size * 70 +
        (this.day - 1) * 45 +
        this.dropsOpened * 25 +
        this.storms * 40 +
        (this.heatwaves || 0) * 35 +
        this.bonus,
    )
  }

  emitHud() {
    const zone = this.zoneAt(this.player.x, this.player.y)
    const obj = OBJECTIVES[this.objIndex]
    const effects = []
    if (this.stats.temp > 40.5) effects.push({ label: 'Heat exhaustion', tone: 'bad' })
    if (this.stats.water < 20) effects.push({ label: 'Dehydrated', tone: 'bad' })
    if (this.inOasis) effects.push({ label: 'At water', tone: 'good' })
    else if (this.inShelter) effects.push({ label: 'In shade', tone: 'good' })
    else if (zone.cool) effects.push({ label: 'Cool air', tone: 'good' })
    if (this.brokenGear) effects.push({ label: 'Gear broken', tone: 'bad' })
    if (this.weather !== 'clear') effects.push({ label: WEATHER[this.weather].label, tone: 'bad' })

    EventBus.emit('hud', {
      water: Math.round(this.stats.water),
      maxWater: Math.round(this.stats.maxWater),
      temp: Math.round(this.stats.temp * 10) / 10,
      hp: Math.round(this.stats.hp),
      energy: Math.round(this.stats.energy),
      day: this.day,
      minutes: Math.floor(this.timeOfDay * 1440),
      weather: this.weather,
      weatherLeft: Math.max(0, Math.ceil(this.weatherLeft)),
      zone: zone.name,
      inv: { ...this.inv },
      tier: this.shelter.tier,
      sheltered: this.inShelter,
      oasis: this.inOasis,
      gear: { ...this.gear },
      broken: this.brokenGear,
      craftMul: this.hero.craftMul,
      score: this.score,
      danger: this.stats.temp > 40.5 || this.stats.water < 16 || this.stats.hp < 34,
      dangerLevel: Math.round(dangerLevel(this.stats) * 100) / 100,
      px: Math.round(this.player.x),
      py: Math.round(this.player.y),
      world: { w: WORLD.w, h: WORLD.h },
      shelter: { x: this.shelter.x, y: this.shelter.y, r: this.shelter.radius, tier: this.shelter.tier },
      drops: this.drops.map((d) => ({ x: Math.round(d.x), y: Math.round(d.y) })),
      zonesSeen: [...this.zonesSeen],
      objective: obj
        ? {
            label: obj.label,
            hint: obj.hint,
            icon: obj.icon,
            progress: Math.min(this.objProgress, obj.target),
            target: obj.target,
          }
        : null,
      objDone: Math.min(this.objIndex, OBJECTIVES.length),
      objTotal: OBJECTIVES.length,
      effects,
      rank: rankFor(this.score),
    })
  }

  // ── caches other survivors left behind ──
  setSharedCaches(rows) {
    if (!Array.isArray(rows) || !rows.length) return
    if (!this.nodes) return
    if (this.cacheSpawned) return
    this.sharedCaches = rows
    this.cacheSpawned = true
    const shuffled = [...rows].sort(() => Math.random() - 0.5).slice(0, 4)
    for (const r of shuffled) {
      const x = Number(r && r.x)
      const y = Number(r && r.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      this.nodes.push(
        makeCacheNode(
          this,
          clamp(x, 90, WORLD.w - 90),
          clamp(y, 90, WORLD.h - 90),
          r.loot && typeof r.loot === 'object' ? r.loot : null,
          r.hero || r.name,
        ),
      )
    }
    EventBus.emit('notice', { text: 'Caches from earlier survivors are out there.', tone: 'info' })
  }

  // ── player actions (called from the React HUD) ──
  craft(id) {
    const rec = RECIPES.find((r) => r.id === id)
    if (!rec) return { ok: false, msg: 'Unknown recipe' }

    if (rec.id === 'drink') {
      if ((this.inv.water || 0) < 1) return { ok: false, msg: 'No water bottles left' }
      if (this.stats.water >= this.stats.maxWater - 1) return { ok: false, msg: 'Already fully hydrated' }
      this.inv.water -= 1
      this.stats.water = clamp(this.stats.water + 38, 0, this.stats.maxWater)
      track('craft', 1)
      this.floatingText(this.player.x, this.player.y - 44, '+38 hydration', '#7fe0ff')
      EventBus.emit('inv', { ...this.inv })
      this.emitHud()
      return { ok: true, msg: 'You drink. The edge comes off.' }
    }

    if (rec.id === 'ration') {
      if ((this.inv.food || 0) < 1) return { ok: false, msg: 'No rations left' }
      this.inv.food -= 1
      this.stats.energy = clamp(this.stats.energy + 45, 0, 100)
      this.stats.water = clamp(this.stats.water + 6, 0, this.stats.maxWater)
      track('craft', 1)
      this.floatingText(this.player.x, this.player.y - 44, '+45 energy', '#ffd479')
      EventBus.emit('inv', { ...this.inv })
      this.emitHud()
      return { ok: true, msg: 'You eat. Energy returns.' }
    }

    if (rec.id === 'repair') {
      if (!this.brokenGear) return { ok: false, msg: 'Nothing needs repairing' }
      const cost = Math.max(1, Math.round(2 * this.hero.craftMul))
      if ((this.inv.metal || 0) < cost) return { ok: false, msg: `Need ${cost - (this.inv.metal || 0)} more scrap` }
      this.inv.metal -= cost
      const fixed = RECIPES.find((r) => r.id === this.brokenGear)
      this.brokenGear = null
      this.crafted += 1
      track('craft', 1)
      this.particleBurst(this.player.x, this.player.y, { count: 12, tint: [0x9fb3c8, 0x8ff0d8] })
      EventBus.emit('inv', { ...this.inv })
      this.emitHud()
      sfx('craft', 0.45)
      return { ok: true, msg: `${fixed ? fixed.name : 'Gear'} repaired` }
    }

    if (rec.kind === 'gear' && this.gear[rec.id]) return { ok: false, msg: 'Already built' }
    if (rec.kind === 'shelter') {
      if (this.shelter.tier >= rec.tier) return { ok: false, msg: 'Already built' }
      if (this.shelter.tier !== rec.tier - 1) return { ok: false, msg: 'Build the previous shelter first' }
    }

    const cost = {}
    for (const [k, v] of Object.entries(rec.cost)) cost[k] = Math.max(1, Math.round(v * this.hero.craftMul))
    for (const [k, v] of Object.entries(cost)) {
      const have = this.inv[k] || 0
      if (have < v) return { ok: false, msg: `Need ${v - have} more ${RESOURCES[k].label}` }
    }
    for (const [k, v] of Object.entries(cost)) this.inv[k] -= v

    if (rec.kind === 'gear') {
      this.gear[rec.id] = true
      if (rec.id === 'pack') this.stats.maxWater = 130
    }
    if (rec.kind === 'shelter') {
      this.shelter.tier = rec.tier
      this.shelter.x = this.player.x
      this.shelter.y = this.player.y
      this.shelter.radius = SHELTER[rec.tier].radius
      this.drawShelter()
      this.cameras.main.flash(200, 255, 200, 120)
    }

    this.crafted += 1
    track('craft', 1)
    EventBus.emit('inv', { ...this.inv })
    this.emitHud()
    this.particleBurst(this.player.x, this.player.y, { count: 18, tint: [0xffc06a, 0x7fe0c8] })
    sfx('craft', 0.5)
    return {
      ok: true,
      msg: rec.kind === 'shelter' ? `${rec.name} pitched — stand in the shade` : `${rec.name} built`,
    }
  }

  drawShelter() {
    this.shelterG.clear()
    if (!this.shelter.tier) {
      this.shelterIcon.setVisible(false)
      return
    }
    const { x, y, radius, tier } = this.shelter
    this.shelterG.fillStyle(0x120c07, 0.22).fillCircle(x, y, radius)
    this.shelterG.lineStyle(3, 0xffb066, 0.4).strokeCircle(x, y, radius)
    this.shelterG.fillStyle(tier === 3 ? 0x2a2a33 : tier === 2 ? 0x6b4a2e : 0xa5793f, 1)
    this.shelterG.fillRoundedRect(x - 40, y - 28, 80, 56, 10)
    this.shelterG.lineStyle(3, 0x1b120a, 0.8).strokeRoundedRect(x - 40, y - 28, 80, 56, 10)
    this.shelterIcon.setVisible(true).setPosition(x, y).setText(tier === 3 ? '🏗️' : tier === 2 ? '🏚️' : '⛺')
  }

  // ── scene API used by React ──
  setPaused(v) {
    this.paused = !!v
    if (v) this.moveTarget = null
  }

  startRun() {
    if (this.dead) {
      this.restartRun()
      return
    }
    this.registry.set('running', true)
    EventBus.emit('mode', 'play')
  }

  // Second Wind — resume the same run with the body patched up.
  revive() {
    if (!this.dead) return false
    this.dead = false
    this.paused = false
    this.stats.hp = Math.max(this.stats.hp, 62)
    this.stats.water = Math.max(this.stats.water, 48)
    this.stats.energy = Math.max(this.stats.energy, 58)
    this.stats.temp = Math.min(this.stats.temp, 39.2)
    if (this.player) {
      this.player.clearTint()
      this.player.setAlpha(1)
    }
    this.cameras.main.startFollow(this.player, true, 0.11, 0.11)
    this.cameras.main.flash(280, 255, 214, 150)
    EventBus.emit('mode', 'play')
    this.time.delayedCall(2800, () => EventBus.emit('eco-tip', { tag: 'start' }))
    EventBus.emit('notice', { text: 'SECOND WIND — the heat lets go. Keep moving.', tone: 'good' })
    return true
  }

  restartRun() {
    this.dead = false
    this.paused = false
    EventBus.emit('mode', 'play')
    this.scene.restart({ hero: this.heroIndex })
  }

  exitRunAndSave() {
    if (!this.exitSaved) {
      this.score = this.computeScore()
      const name = readName() || 'بلا اسم'
      saveName(name)
      saveRun({
        name,
        score: this.score,
        hero: this.hero.name,
        day: this.day,
        seconds: Math.floor(this.elapsed),
        zones: this.zonesSeen.size,
        gathered: this.gathered,
        resources: this.resourceTotal || 0,
        resourceTotal: this.resourceTotal || 0,
        resGained: { ...(this.resGained || {}) },
        objectives: Math.min(this.objIndex, OBJECTIVES.length),
      })
      try {
        const best = Number(localStorage.getItem(BEST_KEY) || 0) || 0
        if (this.score > best) localStorage.setItem(BEST_KEY, String(this.score))
      } catch {
        /* per-device best score is optional */
      }
      this.exitSaved = true
      EventBus.emit('score-update', this.score)
    }
    this.returnToMenu()
  }

  /** Leave the run and open the main menu (React X / death "القائمة"). */
  returnToMenu() {
    this.dead = false
    this.paused = false
    this.moveTarget = null
    try { this.registry.set('running', false) } catch { /* ignore */ }
    EventBus.emit('mode', 'menu')
    this.scene.start('menu')
  }

  die(zone) {
    if (this.dead) return
    this.dead = true
    this.player.anims.stop()
    this.player.setTint(0x9a6b4a)
    this.cameras.main.flash(320, 255, 130, 40)
    this.cameras.main.shake(500, 0.014)
    this.cameras.main.stopFollow()
    const cause = causeOfDeath(this.stats, { weather: this.weather })
    this.score = this.computeScore()
    EventBus.emit('score-update', this.score)

    let best = 0
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0
    } catch {
      best = 0
    }
    const newBest = this.score > best
    if (newBest) {
      try {
        localStorage.setItem(BEST_KEY, String(this.score))
      } catch {
        /* per-device only */
      }
    }

    EventBus.emit('mode', 'dead')
    EventBus.emit('game-over', {
      score: this.score,
      cause,
      hero: this.hero.name,
      heroRole: this.hero.role,
      day: this.day,
      seconds: Math.floor(this.elapsed),
      gathered: this.gathered,
      resourceTotal: this.resourceTotal || 0,
      resGained: { ...(this.resGained || {}) },
      crafted: this.crafted,
      zones: this.zonesSeen.size,
      tier: this.shelter.tier,
      zone: zone.name,
      drops: this.dropsOpened,
      storms: this.storms,
      objectives: Math.min(this.objIndex, OBJECTIVES.length),
      objTotal: OBJECTIVES.length,
      rank: rankFor(this.score),
      best: Math.max(best, this.score),
      newBest,
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
      leftover: { ...this.inv },
    })
  }
}
