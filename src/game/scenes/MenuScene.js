import Phaser from 'phaser'
import { EventBus } from '../../lib/game'
import { rankFor } from '../data/config'
import { getRoster, readLastHero, saveLastHero } from '../data/roster'

const BEST_KEY = 'scorchquest.best'

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0
  } catch {
    return 0
  }
}

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu')
  }

  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.roster = getRoster()
    this.selected = Math.min(readLastHero(), this.roster.length - 1)
    this.starting = false
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)')
    this.registry.set('running', false)
    EventBus.emit('mode', 'menu')
    EventBus.emit('scene-ready', this)

    const titleSize = Math.min(66, W * 0.145)

    this.add
      .text(W / 2, Math.max(56, H * 0.085), '🇪🇬 أيام الحر', {
        fontFamily: 'Bebas Neue, sans-serif',
        fontSize: `${titleSize}px`,
        color: '#ffd9a0',
        stroke: '#3a1c07',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000088', 14, true, true)

    this.add
      .text(W / 2, Math.max(56, H * 0.085) + titleSize * 0.55, 'محاكاة توعوية مناخية', {
        fontFamily: 'Bebas Neue, sans-serif',
        fontSize: `${Math.max(15, Math.min(22, W * 0.05))}px`,
        color: '#ff9d3d',
      })
      .setOrigin(0.5)

    const best = readBest()
    const vet = Math.min(3, Math.floor(best / 1500))
    const bestLine =
      best > 0
        ? `أفضل جولة ${best}  ·  ${rankFor(best).name}${vet > 0 ? `  ·  مخضرم +${vet} ماء` : ''}`
        : 'لا جولات مسجّلة بعد'
    this.add
      .text(W / 2, Math.max(56, H * 0.085) + titleSize * 0.55 + 24, bestLine, {
        fontFamily: 'Bebas Neue, sans-serif',
        fontSize: '14px',
        color: '#e9c79a',
      })
      .setOrigin(0.5)
      .setAlpha(0.7)

    const cols = W >= 820 ? 4 : 2
    const gap = 10
    const pad = 16
    const rows = Math.ceil(this.roster.length / cols)
    const top = Math.max(150, H * 0.085 + titleSize * 0.55 + 52)
    const bottomReserve = 60
    const availH = Math.max(180, H - top - bottomReserve)
    const gridH0 = (availH - (rows - 1) * gap) / rows
    const maxW = (W - pad * 2 - gap * (cols - 1)) / cols

    const cardH = Math.min(gridH0, Math.min(196, maxW) * 1.5)
    const cardW = Math.min(maxW, cardH / 1.5)
    const gridH = rows * cardH + (rows - 1) * gap
    const left = (W - (cols * cardW + (cols - 1) * gap)) / 2
    const gridTop = top + Math.max(0, (availH - gridH) / 2)

    this.cards = []
    const BARS = [
      ['END', 'endurance', '#e0705a'],
      ['SPD', 'speed', '#7fc7e0'],
      ['SCV', 'scavenge', '#e0c36b'],
      ['BLD', 'build', '#8fd6a8'],
    ]

    this.roster.forEach((hero, i) => {
      const cx = left + (i % cols) * (cardW + gap) + cardW / 2
      const cy = gridTop + Math.floor(i / cols) * (cardH + gap) + cardH / 2
      const cardTop = cy - cardH / 2
      const locked = hero.elite && !hero.owned
      const color = Phaser.Display.Color.HexStringToColor(locked ? '#6b5a45' : hero.accent).color

      const card = this.add
        .rectangle(cx, cy, cardW, cardH, locked ? 0x0d0a07 : 0x150d07, 0.82)
        .setStrokeStyle(2, color, locked ? 0.4 : 0.75)
        .setInteractive({ useHandCursor: !locked })

      const sprite = this.add
        .sprite(cx, cardTop + cardH * 0.32, hero.idle)
        .setScale(Math.max(0.62, Math.min(1.15, cardH / 210)))
      sprite.play(hero.idle)
      if (locked) sprite.setAlpha(0.28).setTint(0x777777)
      else if (hero.tint) sprite.setTint(hero.tint) // shop heroes with unique art leave tint null

      this.add
        .text(cx, cardTop + cardH * 0.6, locked ? `${hero.name} 🔒` : hero.elite ? `${hero.name} م${hero.level}` : hero.name, {
          fontFamily: 'Bebas Neue, sans-serif',
          fontSize: `${Math.round(Math.min(cardW * 0.19, cardH * 0.12))}px`,
          color: locked ? '#8a7454' : hero.accent,
        })
        .setOrigin(0.5)

      this.add
        .text(cx, cardTop + cardH * 0.7, (hero.role || hero.roleAr || '').toUpperCase(), {
          fontFamily: 'Bebas Neue, sans-serif',
          fontSize: `${Math.round(Math.max(9, Math.min(cardW * 0.105, 15)))}px`,
          color: '#f5e3c8',
        })
        .setOrigin(0.5)
        .setAlpha(locked ? 0.4 : 0.7)

      this.add
        .text(cx, cardTop + cardH * 0.775, locked ? `🪙${hero.cost.coins} + 🎟️${hero.cost.ep} في المتجر` : hero.elite ? hero.perk : `${hero.perk}${hero.level > 1 ? ` · م${hero.level}` : ''}`, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: `${Math.max(8, Math.round(cardW * 0.062))}px`,
          color: locked ? '#6b5a45' : '#cbb79b',
        })
        .setOrigin(0.5)
        .setAlpha(0.85)

      const barX = cx - cardW / 2 + 12
      const rowGap = Math.max(8, cardH * 0.042)
      BARS.forEach(([label, key, tint], ri) => {
        const y = cardTop + cardH * 0.845 + ri * rowGap
        this.add.text(barX, y, label, {
          fontFamily: 'Bebas Neue, sans-serif',
          fontSize: '8px',
          color: '#e8d5bb',
        }).setOrigin(0, 0.5).setAlpha(0.55)
        const trackW = cardW - 44
        this.add.rectangle(barX + 24, y, trackW, 3, 0xffffff, 0.14).setOrigin(0, 0.5)
        this.add
          .rectangle(barX + 24, y, trackW * (hero.bars[key] || 0.5), 3, tint, 0.95)
          .setOrigin(0, 0.5)
      })

      if (!locked) {
        card.on('pointerover', () => card.setFillStyle(0x2a1a0e, 0.92))
        card.on('pointerout', () => card.setFillStyle(0x150d07, 0.82))
      }
      this.cards.push({ x: cx, y: cy, w: cardW, h: cardH, index: i, locked })
    })

    this.add
      .text(W / 2, Math.min(H - 40, gridTop + gridH + 22), 'اختر ناجياً — ابدأ المحاكاة', {
        fontFamily: 'Bebas Neue, sans-serif',
        fontSize: '17px',
        color: '#ffb968',
      })
      .setOrigin(0.5)
      .setAlpha(0.9)

    this.add
      .text(
        W / 2,
        Math.min(H - 18, gridTop + gridH + 44),
        '🇪🇬 مصر · النيل · توعية مناخية · معلومة بيئية أثناء البقاء',
        {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          color: '#c9b295',
          align: 'center',
          wordWrap: { width: Math.min(W - 32, 520) },
        },
      )
      .setOrigin(0.5)
      .setAlpha(0.55)

    this.input.on('pointerdown', (p) => {
      const hit = this.cards.find((c) => Math.abs(p.x - c.x) < c.w / 2 && Math.abs(p.y - c.y) < c.h / 2)
      if (!hit) return
      if (hit.locked) {
        EventBus.emit('notice', { text: '🔒 هذا البطل متاح في متجر الأحداث', tone: 'info' })
        return
      }
      this.begin(hit.index)
    })

    this.menuResizeTimer = 0
    this.onMenuResize = () => {
      clearTimeout(this.menuResizeTimer)
      this.menuResizeTimer = setTimeout(() => {
        if (this.scene && this.scene.isActive()) this.scene.restart()
      }, 180)
    }
    this.scale.on('resize', this.onMenuResize, this)
    this.events.once('shutdown', () => {
      clearTimeout(this.menuResizeTimer)
      this.scale.off('resize', this.onMenuResize, this)
    })
  }

  startRun() {
    this.begin(this.selected)
  }

  begin(index) {
    if (this.starting) return
    if (this.roster[index] && this.roster[index].elite && !this.roster[index].owned) return
    this.starting = true
    this.selected = index
    saveLastHero(index)
    EventBus.emit('mode', 'play')
    this.scene.start('play', { hero: index })
  }
}
