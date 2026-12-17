// ── أبراج الميراج — strategic tower event ──────────────────────────────────
// Build & upgrade towers on a grid to stop waves of scorpions and vultures
// reaching the oasis core. 100 levels; the calendar unlocks 10 per Thu–Fri
// (gating lives in the events hub — this scene plays one level).
import Phaser from 'phaser'
import { EventBus } from '../../lib/game'
import { recordTowerWin, eco } from '../../lib/economy'
import { sfx } from '../systems/audio'

const COLS = 11
const ROWS = 9
const WAYPOINTS = [
  [0, 1], [9, 1], [9, 3], [1, 3], [1, 5], [10, 5], [10, 7], [5, 7],
]
const CORE_CELL = [5, 7]

const TOWERS = {
  arrow: { icon: '🏹', name: 'برج السهام', cost: 70, range: 2.6, dmg: 15, rate: 1.1, tint: 0xffc94d, desc: 'سريع ودقيق' },
  frost: { icon: '❄️', name: 'برج الصقيع', cost: 105, range: 2.3, dmg: 8, rate: 0.9, tint: 0x7fd8ff, slow: 0.45, desc: 'يبطئ الأعداء' },
  sun: { icon: '☀️', name: 'مدفع الشمس', cost: 165, range: 3.1, dmg: 36, rate: 0.45, tint: 0xff8a3d, desc: 'ضربة ثقيلة' },
}

export default class TowerScene extends Phaser.Scene {
  constructor() {
    super('tower')
  }

  init(data) {
    this.level = Math.max(1, Math.min(100, (data && data.level) || 1))
  }

  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.over = false
    this.speedMul = 1
    this.kills = 0
    this.coreHP = 3

    // board geometry — centered vertically below the HUD
    this.cw = Math.floor(Math.min((W - 20) / COLS, (H - 200) / ROWS))
    this.bx = (W - this.cw * COLS) / 2
    this.by = 92 + Math.max(0, (H - 180 - this.cw * ROWS) / 2)

    // path cells
    this.pathCells = []
    for (let i = 0; i < WAYPOINTS.length - 1; i++) {
      let [x0, y0] = WAYPOINTS[i]
      const [x1, y1] = WAYPOINTS[i + 1]
      const dx = Math.sign(x1 - x0)
      const dy = Math.sign(y1 - y0)
      while (x0 !== x1 || y0 !== y1) {
        this.pathCells.push([x0, y0])
        x0 += dx
        y0 += dy
      }
    }
    this.pathCells.push(WAYPOINTS[WAYPOINTS.length - 1])
    this.pathSet = new Set(this.pathCells.map(([c, r]) => `${c},${r}`))
    // pixel path
    this.pathPts = this.pathCells.map(([c, r]) => this.cellCenter(c, r))

    // level scaling
    const L = this.level
    this.totalEnemies = 10 + L * 2 + (L % 10 === 0 ? 1 : 0)
    this.spawned = 0
    this.spawnInterval = Math.max(0.45, 1.5 - L * 0.045)
    this.spawnTimer = 0.6
    this.enemyHp = Math.round(22 * (1 + 0.28 * (L - 1)))
    this.enemySpeed = 46 + L * 1.8
    this.budget = 220 + L * 30
    this.killReward = Math.round(10 + L * 1.5)
    this.isBossLevel = L % 10 === 0

    this.towers = []
    this.enemies = []
    this.projectiles = []
    this.selected = null // {cell or tower}
    this.popup = null

    this.buildBoard(W, H)
    this.buildHud(W, H)
    this.setupInput()

    EventBus.emit('mode', 'tower')
    EventBus.emit('scene-ready', this)
    this.cameras.main.fadeIn(400, 20, 10, 4)
    EventBus.emit('notice', {
      text: `🗼 أبراج الميراج — المستوى ${L}${this.isBossLevel ? ' · زعيم!' : ''}`,
      tone: 'info',
    })
    this.showMessage(this.isBossLevel ? '⚠️ مستوى الزعيم — ابنِ بذكاء!' : 'اضغط على خانة فوق المسار لبناء برج', 2400)
  }

  cellCenter(c, r) {
    return { x: this.bx + c * this.cw + this.cw / 2, y: this.by + r * this.cw + this.cw / 2 }
  }

  cellAt(x, y) {
    const c = Math.floor((x - this.bx) / this.cw)
    const r = Math.floor((y - this.by) / this.cw)
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null
    return { c, r }
  }

  buildBoard(W, H) {
    this.cameras.main.setBackgroundColor('#b97e46')
    const g = this.add.graphics().setDepth(-10)
    // sand base
    g.fillStyle(0xc68a4a, 1)
    g.fillRoundedRect(this.bx - 8, this.by - 8, this.cw * COLS + 16, this.cw * ROWS + 16, 14)
    // cells
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = this.cellCenter(c, r)
        const onPath = this.pathSet.has(`${c},${r}`)
        g.fillStyle(onPath ? 0x9a6532 : 0xd9a35e, onPath ? 1 : 0.9)
        g.fillRect(p.x - this.cw / 2 + 2, p.y - this.cw / 2 + 2, this.cw - 4, this.cw - 4)
        if (!onPath) {
          g.lineStyle(1, 0x8a5a2e, 0.25)
          g.strokeRect(p.x - this.cw / 2 + 2, p.y - this.cw / 2 + 2, this.cw - 4, this.cw - 4)
        }
      }
    }
    // path direction pebbles
    for (let i = 1; i < this.pathPts.length; i += 2) {
      const p = this.pathPts[i]
      g.fillStyle(0xffe9c4, 0.3)
      g.fillCircle(p.x, p.y, 3)
    }
    // the oasis core at the end of the path
    const core = this.cellCenter(...CORE_CELL)
    this.coreSpr = this.add.text(core.x, core.y - this.cw * 0.4, '💧', { fontSize: `${this.cw}px` })
      .setOrigin(0.5).setDepth(3)
    this.add.circle(core.x, core.y, this.cw * 0.72, 0x2e8fa8, 0.5).setDepth(-5)
    this.tweens.add({ targets: this.coreSpr, scale: 1.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' })

    // build marker for selection
    this.marker = this.add.rectangle(0, 0, this.cw - 4, this.cw - 4)
      .setStrokeStyle(3, 0x8ff0d8, 0.9).setDepth(4).setVisible(false)
    this.rangeCircle = this.add.circle(0, 0, 10).setStrokeStyle(2, 0x8ff0d8, 0.5).setDepth(2).setVisible(false)
  }

  buildHud(W, H) {
    const chip = (x, y, txt, size = 13, origin = 0) => this.add.text(x, y, txt, {
      fontFamily: 'Outfit, sans-serif', fontSize: `${size}px`, color: '#fff3dd',
      backgroundColor: 'rgba(20,13,9,0.68)', padding: { x: 9, y: 5 },
    }).setScrollFactor(0).setDepth(1000).setOrigin(origin, 0)
    this.hudLevel = chip(W / 2, 10, `🗼 المستوى ${this.level}`, 15, 0.5)
    this.hudBudget = chip(10, 10, '', 13)
    this.hudCore = chip(10, 40, '', 13)
    this.hudWave = chip(W - 10, 40, '', 12, 1)
    this.updateHud()

    // buttons: speed / exit
    const btn = (x, y, label, cb) => {
      const b = this.add.rectangle(x, y, 64, 30, 0x241509, 0.9)
        .setStrokeStyle(2, 0xffc94d, 0.5).setScrollFactor(0).setDepth(1000)
        .setInteractive({ useHandCursor: true })
      const t = this.add.text(x, y, label, { fontFamily: 'Outfit, sans-serif', fontSize: '12px', color: '#ffd479' })
        .setOrigin(0.5).setScrollFactor(0).setDepth(1001)
      b.on('pointerdown', cb)
      return { b, t }
    }
    const speed = btn(W - 44, 16, '×1', () => {
      this.speedMul = this.speedMul === 1 ? 2 : 1
      speed.t.setText(`×${this.speedMul}`)
    })
    btn(44, 16, 'خروج ✕', () => this.exitToMenu())
  }

  updateHud() {
    this.hudBudget.setText(`🪙 ${this.budget} رمل`)
    this.hudBudget.setColor(this.budget >= 70 ? '#fff3dd' : '#ff8a7a')
    this.hudCore.setText(`💧 `.repeat(this.coreHP).trim() || '💧 انتهت!')
    this.hudWave.setText(`الأعداء: ${this.totalEnemies - this.spawned + this.enemies.length}`)
  }

  setupInput() {
    this.input.on('pointerdown', (p) => {
      if (this.over) return
      // taps inside an open popup belong to its own buttons — don't re-handle as board taps
      if (this.popup && this.popupXY) {
        const { x, y, w } = this.popupXY
        if (Math.abs(p.x - x) < w / 2 + 6 && Math.abs(p.y - y) < 56) return
      }
      const cell = this.cellAt(p.x, p.y)
      if (!cell) { this.closePopup(); return }
      if (this.pathSet.has(`${cell.c},${cell.r}`)) { this.closePopup(); return }
      const tower = this.towers.find((t) => t.c === cell.c && t.r === cell.r)
      if (tower) this.openTowerPopup(tower, p.x, p.y)
      else this.openBuildPopup(cell, p.x, p.y)
    })
  }

  // ── popups ──
  closePopup() {
    this.selected = null
    this.marker.setVisible(false)
    this.rangeCircle.setVisible(false)
    if (this.popup) {
      this.popup.forEach((o) => o.destroy())
      this.popup = null
    }
  }

  popupBase(x, y) {
    this.closePopup()
    const objs = []
    const bw = Math.min(300, this.scale.width - 24)
    const bx = Phaser.Math.Clamp(x, bw / 2 + 12, this.scale.width - bw / 2 - 12)
    const by = Phaser.Math.Clamp(y - 20, 150, this.scale.height - 130)
    objs.push(this.add.rectangle(bx, by, bw, 92, 0x241509, 0.97)
      .setStrokeStyle(2, 0xffc94d, 0.6).setDepth(1500))
    this.popup = objs
    this.popupXY = { x: bx, y: by, w: bw }
    return { bx, by, bw }
  }

  optBtn(bx, by, i, label, cost, afford, cb) {
    const w = (this.popupXY.w - 24) / 3
    const x = bx - this.popupXY.w / 2 + 12 + w / 2 + i * (w + 0)
    const b = this.add.rectangle(x, by + 10, w - 6, 56, afford ? 0x3a2410 : 0x241509, 1)
      .setStrokeStyle(2, afford ? 0xffc94d : 0x6b4a2e, afford ? 0.8 : 0.4)
      .setDepth(1501).setInteractive({ useHandCursor: afford })
    const t = this.add.text(x, by + 10, `${label}\n🪙${cost}`, {
      fontFamily: 'Outfit, sans-serif', fontSize: '11px', color: afford ? '#fff3dd' : '#8a7454',
      align: 'center', lineSpacing: 3,
    }).setOrigin(0.5).setDepth(1502)
    this.popup.push(b, t)
    if (afford) b.on('pointerdown', cb)
  }

  openBuildPopup(cell, x, y) {
    const { bx, by } = this.popupBase(x, y)
    this.selected = { cell }
    const p = this.cellCenter(cell.c, cell.r)
    this.marker.setPosition(p.x, p.y).setVisible(true)
    const keys = Object.keys(TOWERS)
    keys.forEach((k, i) => {
      const t = TOWERS[k]
      this.optBtn(bx, by, i, `${t.icon} ${t.name}\n<${t.desc}>`, t.cost, this.budget >= t.cost, () => {
        this.buildTower(cell, k)
        this.closePopup()
      })
    })
  }

  openTowerPopup(tower, x, y) {
    const { bx, by, bw } = this.popupBase(x, y)
    this.selected = { tower }
    const upCost = this.upgradeCost(tower)
    const canUp = tower.tier < 3 && this.budget >= upCost
    const sell = Math.floor(tower.spent * 0.6)
    // shrink to two options
    this.popup[0].setSize(bw, 92)
    const mk = (i, label, afford, cb) => {
      const w = (bw - 24) / 2
      const px = bx - bw / 2 + 12 + w / 2 + i * w
      const b = this.add.rectangle(px, by + 10, w - 6, 56, afford ? 0x3a2410 : 0x241509, 1)
        .setStrokeStyle(2, afford ? 0xffc94d : 0x6b4a2e, afford ? 0.8 : 0.4)
        .setDepth(1501).setInteractive({ useHandCursor: afford })
      const t = this.add.text(px, by + 10, label, {
        fontFamily: 'Outfit, sans-serif', fontSize: '11px', color: afford ? '#fff3dd' : '#8a7454',
        align: 'center', lineSpacing: 3,
      }).setOrigin(0.5).setDepth(1502)
      this.popup.push(b, t)
      if (afford) b.on('pointerdown', cb)
    }
    mk(0, `⬆️ ترقية (م${tower.tier + 1})\n🪙${upCost}`, canUp, () => {
      this.budget -= upCost
      tower.tier += 1
      tower.spent += upCost
      this.refreshTower(tower)
      this.closePopup()
      this.updateHud()
      sfx('craft', 0.4)
    })
    mk(1, `♻️ بيع\n+🪙${sell}`, true, () => {
      this.budget += sell
      this.removeTower(tower)
      this.closePopup()
      this.updateHud()
      sfx('pickup', 0.4)
    })
    const p = this.cellCenter(tower.c, tower.r)
    this.marker.setPosition(p.x, p.y).setVisible(true)
  }

  upgradeCost(t) {
    return Math.round(TOWERS[t.kind].cost * 0.85 * t.tier)
  }

  buildTower(cell, kind) {
    const t = TOWERS[kind]
    if (this.budget < t.cost) return
    this.budget -= t.cost
    const p = this.cellCenter(cell.c, cell.r)
    const base = this.add.rectangle(p.x, p.y, this.cw - 8, this.cw - 8, 0x3a2410, 1)
      .setStrokeStyle(2, t.tint, 0.9).setDepth(1)
    const icon = this.add.text(p.x, p.y - 4, t.icon, { fontSize: `${this.cw * 0.5}px` })
      .setOrigin(0.5).setDepth(2)
    const lvlPips = this.add.text(p.x, p.y + this.cw * 0.28, '•', { fontSize: '10px', color: '#ffd479' })
      .setOrigin(0.5).setDepth(2)
    const tower = {
      kind, c: cell.c, r: cell.r, x: p.x, y: p.y,
      tier: 1, spent: t.cost, cd: 0, base, icon, lvlPips,
      dmg: t.dmg, range: t.range, rate: t.rate,
    }
    this.towers.push(tower)
    this.refreshTower(tower)
    this.updateHud()
    this.particleBurst(p.x, p.y, { count: 10, tint: [t.tint] })
    sfx('craft', 0.45)
  }

  refreshTower(t) {
    const def = TOWERS[t.kind]
    const mul = 1 + (t.tier - 1) * 0.65
    t.dmg = def.dmg * mul
    t.rate = def.rate * (1 + (t.tier - 1) * 0.18)
    t.range = def.range + (t.tier - 1) * 0.25
    t.lvlPips.setText('•'.repeat(t.tier))
    t.icon.setScale(1 + (t.tier - 1) * 0.15)
  }

  removeTower(t) {
    t.base.destroy()
    t.icon.destroy()
    t.lvlPips.destroy()
    this.towers = this.towers.filter((x) => x !== t)
  }

  // ── waves ──
  spawnEnemy() {
    const isBoss = this.isBossLevel && this.spawned === this.totalEnemies - 1
    const isVulture = !isBoss && Math.random() < 0.22
    const key = isVulture ? 'vulture_fly' : 'scorpion_walk'
    const start = this.pathPts[0]
    const spr = this.add.sprite(start.x, start.y, key).setDepth(5)
    if (!isVulture) spr.setTint(isBoss ? 0xb04aff : 0xffb060)
    if (isBoss) spr.setScale(1.6)
    spr.play(key)
    const hp = Math.round(this.enemyHp * (isBoss ? 9 : 1) * (0.9 + Math.random() * 0.2))
    this.enemies.push({
      spr, hp, maxHp: hp,
      speed: (this.enemySpeed * (isVulture ? 1.35 : 1) * (isBoss ? 0.75 : 1)) / (this.pathCells.length),
      wp: 1, slowT: 0, slowMul: 1, isBoss, isVulture,
      dist: 0,
    })
    this.spawned += 1
  }

  update(_t, delta) {
    if (this.over) return
    const dt = Math.min(0.06, (delta / 1000)) * this.speedMul

    // spawn
    if (this.spawned < this.totalEnemies) {
      this.spawnTimer -= dt
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnInterval
        this.spawnEnemy()
        this.updateHud()
      }
    }

    this.updateEnemies(dt)
    this.updateTowers(dt)
    this.updateProjectiles(dt)

    // win / lose
    if (this.coreHP <= 0) this.endLevel(false)
    else if (this.spawned >= this.totalEnemies && this.enemies.length === 0) this.endLevel(true)
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      e.slowT = Math.max(0, e.slowT - dt)
      const slow = e.slowT > 0 ? e.slowMul : 1
      const pathLen = this.pathPts.length - 1
      // e.speed is already in path-cells per second (enemySpeed / pathCells.length)
      e.dist += e.speed * slow * dt
      // position along path
      const d = Math.min(e.dist, pathLen)
      const i0 = Math.floor(d)
      const i1 = Math.min(i0 + 1, pathLen)
      const f = d - i0
      const a = this.pathPts[i0]
      const b = this.pathPts[i1]
      e.spr.x = Phaser.Math.Linear(a.x, b.x, f)
      e.spr.y = Phaser.Math.Linear(a.y, b.y, f)
      e.spr.setFlipX(b.x < a.x)
      e.spr.setAlpha(slow < 1 ? 0.75 : 1)
      // tint frost
      if (e.slowT > 0 && !e.isVulture && !e.isBoss) e.spr.setTint(0x9fd8ff)
      else if (!e.isVulture) e.spr.setTint(e.isBoss ? 0xb04aff : 0xffb060)

      // hp bar
      if (!e.hpBar) {
        e.hpBarBg = this.add.rectangle(e.spr.x, e.spr.y - 22, 26, 4, 0x000000, 0.6).setDepth(6)
        e.hpBar = this.add.rectangle(e.spr.x, e.spr.y - 22, 26, 4, 0xff5a4a, 1).setDepth(6)
      }
      e.hpBarBg.setPosition(e.spr.x, e.spr.y - 22).setVisible(e.hp < e.maxHp)
      e.hpBar.setPosition(e.spr.x, e.spr.y - 22).setVisible(e.hp < e.maxHp)
      e.hpBar.width = 26 * Math.max(0, e.hp / e.maxHp)

      if (e.dist >= pathLen) {
        // reached the oasis
        this.coreHP -= e.isBoss ? 2 : 1
        this.cameras.main.shake(260, 0.012)
        EventBus.emit('notice', { text: '💧 العين تُنهَك! وصل عدو إلى الواحة', tone: 'bad' })
        sfx('alert', 0.45)
        this.destroyEnemy(i)
        this.updateHud()
      }
    }
  }

  destroyEnemy(i) {
    const e = this.enemies[i]
    e.spr.destroy()
    e.hpBar?.destroy()
    e.hpBarBg?.destroy()
    this.enemies.splice(i, 1)
  }

  updateTowers(dt) {
    for (const t of this.towers) {
      t.cd -= dt
      if (t.cd > 0) continue
      // find target: furthest along path in range
      let best = null
      let bestD = -1
      const rangePx = t.range * this.cw
      for (const e of this.enemies) {
        const d = Phaser.Math.Distance.Between(t.x, t.y, e.spr.x, e.spr.y)
        if (d <= rangePx && e.dist > bestD) { best = e; bestD = e.dist }
      }
      if (!best) continue
      t.cd = 1 / t.rate
      const def = TOWERS[t.kind]
      const proj = this.add.circle(t.x, t.y - 8, t.kind === 'sun' ? 7 : 4, def.tint, 1).setDepth(7)
      this.projectiles.push({ spr: proj, target: best, dmg: t.dmg, kind: t.kind, speed: 9 })
      // recoil
      this.tweens.add({ targets: t.icon, y: t.y - 8, duration: 90, yoyo: true })
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]
      const e = p.target
      if (!e || !this.enemies.includes(e)) { p.spr.destroy(); this.projectiles.splice(i, 1); continue }
      const d = Phaser.Math.Distance.Between(p.spr.x, p.spr.y, e.spr.x, e.spr.y)
      if (d < 12) {
        e.hp -= p.dmg
        if (p.kind === 'frost') { e.slowT = 1.6; e.slowMul = TOWERS.frost.slow }
        this.particleBurst(e.spr.x, e.spr.y, { count: 4, tint: [0xffe9c4], speed: 70, lifespan: 250 })
        p.spr.destroy()
        this.projectiles.splice(i, 1)
        if (e.hp <= 0) {
          this.kills += 1
          this.budget += this.killReward * (e.isBoss ? 5 : 1)
          this.floatingText(e.spr.x, e.spr.y - 18, `+${this.killReward * (e.isBoss ? 5 : 1)}`, '#ffc94d')
          this.particleBurst(e.spr.x, e.spr.y, { count: 12, tint: [0xffb060, 0xffe9c4] })
          sfx('pickup', 0.25)
          const idx = this.enemies.indexOf(e)
          if (idx >= 0) this.destroyEnemy(idx)
          this.updateHud()
        }
        continue
      }
      const ang = Math.atan2(e.spr.y - p.spr.y, e.spr.x - p.spr.x)
      p.spr.x += Math.cos(ang) * p.speed * this.cw * dt
      p.spr.y += Math.sin(ang) * p.speed * this.cw * dt
    }
  }

  endLevel(won) {
    if (this.over) return
    this.over = true
    this.closePopup()
    const W = this.scale.width
    const H = this.scale.height
    let rewards = null
    if (won) rewards = recordTowerWin(this.level, this.kills)
    EventBus.emit(won ? 'score-update' : 'game-over', { score: this.kills * 10, tower: true })

    this.add.rectangle(W / 2, H / 2, W, H, 0x0e0805, 0.82).setDepth(2000).setScrollFactor(0)
    this.add.rectangle(W / 2, H / 2, Math.min(360, W - 40), 340, 0x241509, 0.98)
      .setStrokeStyle(2, won ? 0x8ff0d8 : 0xff6a4a, 0.8).setDepth(2001).setScrollFactor(0)
    const cx = W / 2
    this.add.text(cx, H / 2 - 130, won ? '✅ انتصار!' : '💧 سقطت الواحة', {
      fontFamily: 'Bebas Neue, sans-serif', fontSize: '36px',
      color: won ? '#8ff0d8' : '#ff8a7a',
    }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    this.add.text(cx, H / 2 - 88, `المستوى ${this.level} · ${this.kills} قتيل`, {
      fontFamily: 'Outfit, sans-serif', fontSize: '13px', color: '#cbb79b',
    }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
    if (won && rewards) {
      this.add.text(cx, H / 2 - 56, `+${rewards.coins} 🪙   +${rewards.ep} 🎟️${rewards.gift ? '   +📦' : ''}`, {
        fontFamily: 'Outfit, sans-serif', fontSize: '15px', color: '#ffd479',
      }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
      if (rewards.isNewBest) {
        this.add.text(cx, H / 2 - 30, '🏆 رقم قياسي جديد!', {
          fontFamily: 'Outfit, sans-serif', fontSize: '12px', color: '#ffe066',
        }).setOrigin(0.5).setDepth(2002).setScrollFactor(0)
      }
    }

    const mkBtn = (by, label, fill, cb) => {
      const b = this.add.rectangle(cx, by, 220, 44, fill, 1)
        .setStrokeStyle(2, 0x000000, 0.4).setDepth(2002).setScrollFactor(0)
        .setInteractive({ useHandCursor: true })
      this.add.text(cx, by, label, {
        fontFamily: 'Bebas Neue, sans-serif', fontSize: '19px', color: '#1b120a',
      }).setOrigin(0.5).setDepth(2003).setScrollFactor(0)
      b.on('pointerdown', cb)
    }
    if (won && this.level < 100) {
      mkBtn(H / 2 + 34, `▶ المستوى ${this.level + 1}`, 0x8ff0d8, () => {
        this.scene.restart({ level: this.level + 1 })
      })
    } else if (!won) {
      mkBtn(H / 2 + 34, '🔄 إعادة المحاولة', 0xffc94d, () => {
        this.scene.restart({ level: this.level })
      })
    }
    mkBtn(H / 2 + 92, '🏠 القائمة', 0xffc94d, () => this.exitToMenu())
  }

  exitToMenu() {
    EventBus.emit('mode', 'menu')
    this.scene.start('menu')
  }

  startRun() {
    if (!this.over) this.speedMul = 2
  }
}
