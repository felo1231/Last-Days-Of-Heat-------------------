// ── سباق العقبان — Subway-style 10-racer desert runner ─────────────────────
// 3 lanes, swipe/arrow controls, yellow scorpions to jump, vultures to roll
// under. Collect dune coins (custom octagon), ⭐ (+2s each) and 🎁 gift boxes
// with in-race powerups. Race duration = 90s × your star rank.
import Phaser from 'phaser'
import { EventBus } from '../../lib/game'
import { RIVALS, raceRewards, RACE } from '../data/economy'
import {
  eco, raceDuration, upgradeLevel, recordRace, track,
} from '../../lib/economy'
import { playableRoster } from '../data/roster'
import { sfx } from '../systems/audio'

function resolveHero(index) {
  const roster = playableRoster()
  return roster[Math.min(index, roster.length - 1)] || roster[0]
}

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super('race')
  }

  init(data) {
    this.heroIndex = data && typeof data.hero === 'number' ? data.hero : 0
    this.restartLevel = data && data.retry ? 1 : 0
  }

  // ── custom currency art: distinctive octagonal dune coin ──
  makeCoinTexture() {
    if (this.textures.exists('dune_coin')) return
    const g = this.make.graphics({ add: false })
    const oct = (cx, cy, r, rot = Math.PI / 8) => {
      g.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = rot + (i / 8) * Math.PI * 2
        const x = cx + Math.cos(a) * r
        const y = cy + Math.sin(a) * r
        if (i === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.closePath()
      g.fillPath()
    }
    // dark rim, gold body, bright inner, embossed diamond
    g.fillStyle(0x7a4d0e, 1); oct(20, 20, 19)
    g.fillStyle(0xffc94d, 1); oct(20, 20, 17)
    g.fillStyle(0xffe08a, 1); oct(20, 20, 12)
    g.fillStyle(0xd99a26, 1)
    g.fillTriangle(20, 9, 27, 20, 20, 31)
    g.fillTriangle(20, 9, 13, 20, 20, 31)
    g.fillStyle(0xfff3c4, 1)
    g.fillTriangle(20, 13, 24, 20, 20, 27)
    g.fillTriangle(20, 13, 16, 20, 20, 27)
    g.generateTexture('dune_coin', 40, 40)
    g.destroy()
  }

  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.makeCoinTexture()

    this.hero = resolveHero(this.heroIndex)
    this.over = false
    this.started = false

    // duration: star rank multiplier (+2s per star collected mid-race)
    this.baseTime = raceDuration()
    this.timeLeft = this.baseTime
    this.elapsed = 0
    this.coinsCollected = 0
    this.starsCollected = 0
    this.combo = 0

    // lanes
    this.laneW = Math.min(120, W * 0.24)
    this.laneX = (i) => W / 2 + (i - 1) * this.laneW
    this.playerY = H * 0.76
    this.lane = 1

    // upgrades
    this.bootsMul = RACE_UP('boots')
    this.magnetMul = RACE_UP('magnet')
    this.shieldLvl = upgradeLevel('shield')
    this.luckMul = RACE_UP('luck')
    this.shield = this.shieldLvl > 0
    this.magnetT = 0
    this.doubleT = 0
    this.boostT = 0
    this.stumbleT = 0
    this.invulnT = 0
    this.airY = 0 // <0 while jumping
    this.rollingT = 0

    // scrolling world
    this.scroll = 0
    this.baseSpeed = 400
    this.objects = []
    this.spawnTimer = 0.8
    this.duneOffset = 0

    this.buildWorld(W, H)
    this.buildPlayer(W, H)
    this.buildHud(W, H)
    this.setupInput()

    // 9 AI rivals
    this.bots = RIVALS.map((name, i) => ({
      name,
      factor: 0.86 + ((i * 37) % 29) / 100, // 0.86–1.14 spread
      dist: 0,
      stumbleT: 0,
      eventT: 4 + ((i * 53) % 20),
    }))
    this.playerDist = 0

    EventBus.emit('mode', 'race')
    EventBus.emit('scene-ready', this)
    EventBus.emit('notice', {
      text: `🏁 السباق بدأ! ${Math.round(this.baseTime)} ثانية ×${eco().starRank} ⭐`,
      tone: 'info',
    })
    this.cameras.main.fadeIn(400, 20, 10, 4)
    this.showMessage('اسحب يمين/شمال للتفادي · اسحب فوق للقفز · تحت للانبطاح', 2600)
    this.time.delayedCall(900, () => { this.started = true })
  }

  buildWorld(W, H) {
    this.cameras.main.setBackgroundColor('#c68a4a')
    // lane sand stripes
    this.laneGfx = this.add.graphics().setDepth(-5)
    // moving dune dashes between lanes
    this.dashes = []
    for (let i = 0; i < 16; i++) {
      const d = this.add.rectangle(W / 2, (i / 16) * H, this.laneW * 2.6, 3, 0xffe9c4, 0.18)
        .setDepth(-4)
      this.dashes.push(d)
    }
    // side rocks
    this.rocks = []
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? 0.06 : 0.94
      const r = this.add.text(W * side, (i / 10) * H, i % 4 === 0 ? '🌵' : '🪨', {
        fontSize: `${26 + (i % 3) * 8}px`,
      }).setOrigin(0.5).setAlpha(0.7).setDepth(-3)
      this.rocks.push(r)
    }
    this.drawLanes(W, H)
  }

  drawLanes(W, H) {
    const g = this.laneGfx
    g.clear()
    // darker track
    g.fillStyle(0xa06a34, 0.45)
    g.fillRoundedRect(this.laneX(0) - this.laneW * 0.62, -20, this.laneW * 2.24, H + 40, 30)
    g.lineStyle(3, 0xffe9c4, 0.25)
    for (let i = 0; i < 2; i++) {
      const x = this.laneX(i) + this.laneW / 2
      g.lineBetween(x, 0, x, H)
    }
  }

  buildPlayer(W, H) {
    this.shadow = this.add.ellipse(this.laneX(1), this.playerY + 30, 52, 16, 0x000000, 0.3).setDepth(9)
    this.player = this.add.sprite(this.laneX(1), this.playerY, this.hero.run).setDepth(10)
    if (this.hero.tint) this.player.setTint(this.hero.tint)
    this.player.play(this.hero.run)
    this.shieldRing = this.add.circle(this.laneX(1), this.playerY, 44)
      .setStrokeStyle(3, 0x7fe0ff, 0.8).setDepth(11).setVisible(this.shield)
  }

  buildHud(W, H) {
    const chip = (x, y, txt, size = 13) => this.add.text(x, y, txt, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: `${size}px`,
      color: '#fff3dd',
      backgroundColor: 'rgba(20,13,9,0.65)',
      padding: { x: 10, y: 5 },
    }).setScrollFactor(0).setDepth(1000).setOrigin(0.5, 0)
    this.hudTime = chip(W / 2, 10, '⏱ 0:00')
    this.hudCoins = chip(64, 10, '🪙 0', 12).setOrigin(0, 0)
    this.hudStars = chip(64, 38, '⭐ 0 (+0ث)', 11).setOrigin(0, 0)
    this.hudRank = chip(W - 64, 10, '#5/10', 14).setOrigin(1, 0)
    this.hudPower = chip(W / 2, 40, '', 10)
    // race progress bar: you vs leader
    this.barBg = this.add.rectangle(W / 2, H - 16, Math.min(320, W - 60), 5, 0x000000, 0.4)
      .setScrollFactor(0).setDepth(1000)
    this.barYou = this.add.rectangle(W / 2 - this.barBg.width / 2, H - 16, 4, 12, 0xffc94d, 1)
      .setScrollFactor(0).setDepth(1001)
    this.barLead = this.add.rectangle(W / 2 - this.barBg.width / 2, H - 24, 4, 8, 0xff6a4a, 1)
      .setScrollFactor(0).setDepth(1001)
  }

  setupInput() {
    this.cursors = this.input.keyboard ? this.input.keyboard.createCursorKeys() : null
    this.wasd = this.input.keyboard ? this.input.keyboard.addKeys('W,A,S,D') : null
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-LEFT', () => this.shiftLane(-1))
      this.input.keyboard.on('keydown-RIGHT', () => this.shiftLane(1))
      this.input.keyboard.on('keydown-UP', () => this.jump())
      this.input.keyboard.on('keydown-DOWN', () => this.roll())
      this.input.keyboard.on('keydown-SPACE', () => this.jump())
    }
    let down = null
    this.input.on('pointerdown', (p) => { down = { x: p.x, y: p.y } })
    this.input.on('pointerup', (p) => {
      if (!down || this.over) return
      const dx = p.x - down.x
      const dy = p.y - down.y
      down = null
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) this.shiftLane(dx > 0 ? 1 : -1)
      else if (dy < -36) this.jump()
      else if (dy > 36) this.roll()
      else this.shiftLane(p.x > this.scale.width / 2 ? 1 : -1) // quick tap = step that way
    })
  }

  // ── controls ──
  shiftLane(dir) {
    if (this.over || this.stumbleT > 0) return
    const next = Phaser.Math.Clamp(this.lane + dir, 0, RACE.lanes - 1)
    if (next === this.lane) return
    this.lane = next
    sfx('pickup', 0.15)
  }

  jump() {
    if (this.over || this.stumbleT > 0 || this.airY < -4 || this.rollingT > 0) return
    this.tweens.add({ targets: this, airY: -104, duration: 260, ease: 'Quad.out', yoyo: true })
  }

  roll() {
    if (this.over || this.stumbleT > 0 || this.airY < -4 || this.rollingT > 0) return
    this.rollingT = 0.55
    this.tweens.add({ targets: this.player, scaleY: 0.55, duration: 120, yoyo: true })
  }

  currentSpeed() {
    const ramp = 1 + (this.elapsed / Math.max(1, this.baseTime)) * 0.4
    const boost = this.boostT > 0 ? 1.25 : 1
    const stumble = this.stumbleT > 0 ? 0.35 : 1
    return this.baseSpeed * this.bootsMul * ramp * boost * stumble
  }

  // ── spawning ──
  spawnPattern() {
    const W = this.scale.width
    const y = -90
    const lane = () => Math.floor(Math.random() * RACE.lanes)
    const frac = this.elapsed / Math.max(1, this.baseTime)
    const obstChance = 0.5 + frac * 0.35
    const roll = Math.random()
    const luck = this.luckMul

    if (roll < 0.34) {
      // coin line
      const l = lane()
      const n = 4 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) this.spawnCoin(this.laneX(l), y - i * 52)
      if (Math.random() < 0.3 * luck) this.spawnStar(this.laneX(l), y - n * 52 - 20)
    } else if (roll < 0.5 && frac > 0.08) {
      // obstacle in one lane + coins in another
      const lo = lane()
      this.spawnObstacle(Math.random() < 0.6 ? 'scorpion' : 'vulture', this.laneX(lo), y)
      const cl = (lo + 1 + Math.floor(Math.random() * 2)) % 3
      for (let i = 0; i < 4; i++) this.spawnCoin(this.laneX(cl), y - i * 54)
    } else if (roll < 0.5 + obstChance * 0.3 && frac > 0.12) {
      // double obstacle wall — one lane stays open
      const open = lane()
      for (let l = 0; l < 3; l++) {
        if (l === open) continue
        this.spawnObstacle(Math.random() < 0.5 ? 'scorpion' : 'vulture', this.laneX(l), y)
      }
      if (open !== 1 && Math.random() < 0.4) this.spawnGift(this.laneX(open), y - 70)
    } else if (roll < 0.86) {
      // zigzag coins
      let l = lane()
      for (let i = 0; i < 6; i++) {
        this.spawnCoin(this.laneX(l), y - i * 50)
        if (Math.random() < 0.45) l = Phaser.Math.Clamp(l + (Math.random() < 0.5 ? -1 : 1), 0, 2)
      }
    } else if (roll < 0.93) {
      this.spawnStar(this.laneX(lane()), y)
      if (Math.random() < 0.5) this.spawnCoin(this.laneX(lane()), y - 60)
    } else {
      this.spawnGift(this.laneX(lane()), y)
    }
  }

  spawnCoin(x, y) {
    const s = this.add.image(x, y, 'dune_coin').setDepth(6).setScale(0.8)
    this.objects.push({ kind: 'coin', spr: s, x, y })
  }

  spawnStar(x, y) {
    const s = this.add.text(x, y, '⭐', { fontSize: '30px' }).setOrigin(0.5).setDepth(6)
    this.tweens.add({ targets: s, angle: 20, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
    this.objects.push({ kind: 'star', spr: s, x, y })
  }

  spawnGift(x, y) {
    const s = this.add.text(x, y, '🎁', { fontSize: '32px' }).setOrigin(0.5).setDepth(6)
    this.tweens.add({ targets: s, scale: 1.15, duration: 350, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
    this.objects.push({ kind: 'gift', spr: s, x, y })
  }

  spawnObstacle(kind, x, y) {
    const key = kind === 'vulture' ? 'vulture_fly' : 'scorpion_walk'
    const s = this.add.sprite(x, y + (kind === 'vulture' ? -46 : 0), key).setDepth(7)
    if (kind === 'scorpion') s.setTint(0xffd54a) // the yellow scorpions
    s.play(key)
    this.objects.push({ kind, spr: s, x, y: s.y, passed: false })
  }

  // ── update ──
  update(_t, delta) {
    if (this.over) return
    const dt = Math.min(0.05, delta / 1000)
    if (!this.started) return

    this.elapsed += dt
    this.timeLeft -= dt
    this.magnetT = Math.max(0, this.magnetT - dt)
    this.doubleT = Math.max(0, this.doubleT - dt)
    this.boostT = Math.max(0, this.boostT - dt)
    this.stumbleT = Math.max(0, this.stumbleT - dt)
    this.invulnT = Math.max(0, this.invulnT - dt)
    this.rollingT = Math.max(0, this.rollingT - dt)

    const speed = this.currentSpeed()
    this.scroll += speed * dt
    this.playerDist += (speed * dt) / 46

    // bots progress
    for (const b of this.bots) {
      b.eventT -= dt
      if (b.eventT <= 0) {
        b.eventT = 5 + Math.random() * 14
        b.stumbleT = 0.9 + Math.random() * 0.9 // they trip over obstacles too
      }
      b.stumbleT = Math.max(0, b.stumbleT - dt)
      b.dist += ((this.baseSpeed * b.factor * (b.stumbleT > 0 ? 0.3 : 1)) * dt) / 46
    }

    this.moveWorld(speed, dt)
    this.updatePlayer(dt)
    this.updateObjects(speed, dt)
    this.updateHud()

    if (this.timeLeft <= 0) this.finish()
  }

  moveWorld(speed, dt) {
    const H = this.scale.height
    const W = this.scale.width
    for (const d of this.dashes) {
      d.y += speed * dt * 0.9
      if (d.y > H + 10) d.y = -10
    }
    for (const r of this.rocks) {
      r.y += speed * dt
      if (r.y > H + 40) {
        r.y = -40
        r.x = W * (Math.random() < 0.5 ? 0.05 + Math.random() * 0.04 : 0.91 + Math.random() * 0.04)
      }
    }
  }

  updatePlayer(dt) {
    const px = this.laneX(this.lane)
    this.player.x = Phaser.Math.Linear(this.player.x, px, Math.min(1, dt * 14))
    this.player.y = this.playerY + this.airY
    if (Math.abs(this.player.x - px) > 6) this.player.setFlipX(this.player.x > px)
    this.shadow.setPosition(this.player.x, this.playerY + 30)
    this.shadow.setScale(1 + this.airY / 300, 1)
    this.shieldRing.setPosition(this.player.x, this.player.y).setVisible(this.shield)
    this.shieldRing.rotation += dt * 2
  }

  updateObjects(speed, dt) {
    const H = this.scale.height
    const px = this.player.x
    const py = this.player.y

    this.spawnTimer -= dt
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.42, 0.78 - (this.elapsed / this.baseTime) * 0.25)
      this.spawnPattern()
    }

    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i]
      o.y += speed * dt
      o.spr.y = o.y

      // magnet pulls coins
      if (o.kind === 'coin' && this.magnetT > 0) {
        const d = Phaser.Math.Distance.Between(o.x, o.y, px, py)
        const range = 120 * this.magnetMul
        if (d < range) {
          o.x = Phaser.Math.Linear(o.x, px, dt * 10)
          o.y = Phaser.Math.Linear(o.y, py, dt * 10)
          o.spr.x = o.x
        }
      }

      if (o.y > H + 90) {
        o.spr.destroy()
        this.objects.splice(i, 1)
        continue
      }

      const dx = Math.abs(o.x - px)
      const dy = Math.abs(o.y - py)

      if (o.kind === 'coin') {
        if (dx < 46 && dy < 52) this.collectCoin(o, i)
      } else if (o.kind === 'star') {
        if (dx < 44 && dy < 50) this.collectStar(o, i)
      } else if (o.kind === 'gift') {
        if (dx < 46 && dy < 52) this.collectGift(o, i)
      } else if (this.invulnT <= 0 && this.stumbleT <= 0 && dx < 42 && dy < 50) {
        const groundHit = o.kind === 'scorpion' && this.airY > -34
        const airHit = o.kind === 'vulture' && this.rollingT <= 0
        if (groundHit || airHit) this.hitObstacle(o)
        else if (!o.passed && o.y > py) {
          o.passed = true
          this.combo += 1
        }
      }
    }
  }

  collectCoin(o, i) {
    const val = this.doubleT > 0 ? 2 : 1
    this.coinsCollected += val
    this.combo += 1
    this.floatingText(o.x, o.y, `+${val}`, '#FFC94D')
    this.particleBurst(o.x, o.y, { count: 5, tint: [0xffc94d, 0xffe08a], speed: 90, lifespan: 300 })
    o.spr.destroy()
    this.objects.splice(i, 1)
    sfx('pickup', 0.2)
  }

  collectStar(o, i) {
    this.starsCollected += 1
    this.timeLeft += RACE.starTimeBonus
    this.floatingText(o.x, o.y, `+${RACE.starTimeBonus}ث ⭐`, '#FFE066')
    this.particleBurst(o.x, o.y, { count: 12, tint: [0xffe066, 0xfff3c4], speed: 120 })
    o.spr.destroy()
    this.objects.splice(i, 1)
    sfx('craft', 0.3)
  }

  collectGift(o, i) {
    const rolls = [
      { icon: '🧲', msg: 'مغناطيس 8 ثواني!', apply: () => { this.magnetT = 8 } },
      { icon: '✨', msg: 'عملات مضاعفة 10 ثواني!', apply: () => { this.doubleT = 10 } },
      { icon: '🛡️', msg: 'درع!', apply: () => { this.shield = true } },
      { icon: '🚀', msg: 'دفعة سرعة!', apply: () => { this.boostT = 5 } },
    ]
    const r = rolls[Math.floor(Math.random() * rolls.length)]
    r.apply()
    this.showMessage(`${r.icon} ${r.msg}`, 1300)
    this.particleBurst(o.x, o.y, { count: 18, tint: [0x8ff0d8, 0xffc94d] })
    o.spr.destroy()
    this.objects.splice(i, 1)
    sfx('craft', 0.4)
  }

  hitObstacle(o) {
    if (this.shield) {
      this.shield = false
      this.invulnT = 1.4
      this.showMessage('🛡️ الدرع امتص الضربة!', 1100)
      this.particleBurst(this.player.x, this.player.y, { count: 16, tint: [0x7fe0ff] })
      sfx('alert', 0.3)
      return
    }
    this.stumbleT = Math.max(0.6, 1.15 - this.shieldLvl * 0.07)
    this.invulnT = 1.2
    this.combo = 0
    this.player.setTint(0xff6a4a)
    this.time.delayedCall(200, () => { if (this.player.active) this.player.clearTint() })
    this.cameras.main.shake(200, 0.012)
    this.floatingText(this.player.x, this.player.y - 50, o.kind === 'scorpion' ? 'لدغة!' : 'خدش!', '#ff6a4a')
    sfx('alert', 0.4)
  }

  rank() {
    let r = 1
    for (const b of this.bots) if (b.dist > this.playerDist) r += 1
    return r
  }

  updateHud() {
    const t = Math.max(0, Math.ceil(this.timeLeft))
    this.hudTime.setText(`⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`)
    this.hudTime.setColor(t < 15 ? '#ff8a7a' : '#fff3dd')
    this.hudCoins.setText(`🪙 ${this.coinsCollected}`)
    this.hudStars.setText(`⭐ ${this.starsCollected} (+${this.starsCollected * RACE.starTimeBonus}ث)`)
    this.hudRank.setText(`#${this.rank()}/10`)
    const pw = []
    if (this.magnetT > 0) pw.push(`🧲${Math.ceil(this.magnetT)}`)
    if (this.doubleT > 0) pw.push(`✨${Math.ceil(this.doubleT)}`)
    if (this.boostT > 0) pw.push(`🚀${Math.ceil(this.boostT)}`)
    if (this.shield) pw.push('🛡️')
    this.hudPower.setText(pw.join('  '))
    // progress bar vs leader
    const best = Math.max(...this.bots.map((b) => b.dist), this.playerDist, 1)
    const half = this.barBg.width / 2
    this.barYou.x = this.barBg.x - half + (this.playerDist / best) * this.barBg.width
    const lead = Math.max(...this.bots.map((b) => b.dist))
    this.barLead.x = this.barBg.x - half + (lead / best) * this.barBg.width
  }

  finish() {
    this.over = true
    this.started = false
    const place = this.rank()
    const rw = raceRewards(place, this.coinsCollected, this.starsCollected)
    const totalCoins = this.coinsCollected + rw.coinsBonus
    recordRace({ place, coins: totalCoins, ep: rw.ep, gifts: rw.gift ? 1 : 0 })
    track('raceCoins', this.coinsCollected)
    EventBus.emit('score-update', totalCoins)
    EventBus.emit('game-over', { score: totalCoins, race: true })
    this.showResults(place, totalCoins, rw)
  }

  showResults(place, totalCoins, rw) {
    const W = this.scale.width
    const H = this.scale.height
    const medal = place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🏅'

    this.add.rectangle(W / 2, H / 2, W, H, 0x0e0805, 0.82).setDepth(2000).setScrollFactor(0)
    const panel = this.add.rectangle(W / 2, H / 2, Math.min(360, W - 40), 380, 0x241509, 0.98)
      .setStrokeStyle(2, 0xffc94d, 0.7).setDepth(2001).setScrollFactor(0)
    const cx = W / 2
    let y = H / 2 - 150
    this.add.text(cx, y, `${medal} المركز ${place} من 10`, {
      fontFamily: 'Bebas Neue, sans-serif', fontSize: '34px', color: '#ffd479',
    }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    y += 46
    this.add.text(cx, y, `المسافة: ${Math.round(this.playerDist)} متر`, {
      fontFamily: 'Outfit, sans-serif', fontSize: '13px', color: '#cbb79b',
    }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    y += 34
    this.add.text(cx, y, `🪙 ${totalCoins} عملة   ⭐ ${this.starsCollected} نجمة   🎟️ +${rw.ep} نقطة`, {
      fontFamily: 'Outfit, sans-serif', fontSize: '14px', color: '#fff3dd',
    }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    y += 30
    if (rw.gift) {
      this.add.text(cx, y, '📦 صندوق هدية إضافي لأول 3 مراكز!', {
        fontFamily: 'Outfit, sans-serif', fontSize: '12px', color: '#8ff0d8',
      }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
      y += 26
    }
    // top 5 standings
    const rows = [
      { name: 'أنت', dist: this.playerDist, you: true },
      ...this.bots.map((b) => ({ name: b.name, dist: b.dist })),
    ].sort((a, b) => b.dist - a.dist).slice(0, 5)
    rows.forEach((r, i) => {
      this.add.text(cx, y + i * 22, `${i + 1}. ${r.you ? '⭐ أنت' : r.name} — ${Math.round(r.dist)}م`, {
        fontFamily: 'Outfit, sans-serif', fontSize: '12px',
        color: r.you ? '#ffd479' : '#cbb79b',
      }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    })

    const mkBtn = (by, label, fill, cb) => {
      const b = this.add.rectangle(cx, by, 220, 46, fill, 1)
        .setStrokeStyle(2, 0x000000, 0.4).setDepth(2002).setScrollFactor(0)
        .setInteractive({ useHandCursor: true })
      const t = this.add.text(cx, by, label, {
        fontFamily: 'Bebas Neue, sans-serif', fontSize: '20px', color: '#1b120a',
      }).setOrigin(0.5).setDepth(2003).setScrollFactor(0)
      b.on('pointerover', () => b.setScale(1.04))
      b.on('pointerout', () => b.setScale(1))
      b.on('pointerdown', cb)
      return b
    }
    mkBtn(H / 2 + 118, '🔄 سباق جديد', 0xffc94d, () => this.scene.restart({ hero: this.heroIndex }))
    mkBtn(H / 2 + 172, '🏠 القائمة', 0x8ff0d8, () => {
      EventBus.emit('mode', 'menu')
      this.scene.start('menu')
    })
  }

  startRun() {
    // play-check contract: start the race
    if (!this.started && !this.over) this.started = true
  }
}

// helper reading upgrade effects with lvl 0 fallback
function RACE_UP(id) {
  const lvl = upgradeLevel(id)
  if (id === 'boots') return 1 + 0.04 * lvl
  if (id === 'magnet') return 1 + 0.28 * lvl
  if (id === 'luck') return 1 + 0.15 * lvl
  return lvl
}
