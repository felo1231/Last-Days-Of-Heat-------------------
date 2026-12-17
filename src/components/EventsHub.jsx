import { useEffect, useMemo, useState } from 'react'
import { EVENTS, eventState, towerLevelsUnlocked, fmtDuration, msUntilNextOpen } from '../game/data/events'
import { RACE_UPGRADES, SHOP_HEROES, heroLevelCost, MISSIONS_PER_STAR, GIFT_BOX, RACE } from '../game/data/economy'
import {
  eco, ecoOnChange, currentMission, raceDuration, buyUpgrade, buyHero, buyHeroLevel,
  heroLevel, ownsHero, rollGift, giftLabel, towerLeaderboard, upgradeLevel, buyGiftBox,
} from '../lib/economy'
import { HEROES } from '../game/data/config'

const TABS = [
  ['events', '🎪 الأحداث'],
  ['missions', '⭐ المهام'],
  ['shop', '🛒 المتجر'],
  ['board', '🏆 المتصدرون'],
]

function Wallet({ s }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <span className="scorch-chip rounded-full px-2.5 py-1 text-[#FFC94D]">🪙 {s.coins}</span>
      <span className="scorch-chip rounded-full px-2.5 py-1 text-[#8FF0D8]">🎟️ {s.ep}</span>
      <span className="scorch-chip rounded-full px-2.5 py-1 text-[#FFE066]">📦 {s.gifts}</span>
      <span className="scorch-chip rounded-full px-2.5 py-1 text-[#FFE066]">⭐ ×{s.starRank}</span>
    </div>
  )
}

export default function EventsHub({ onClose, onPlayRace, onPlayTower }) {
  const [tab, setTab] = useState('events')
  const [, force] = useState(0)
  const [now, setNow] = useState(() => new Date())
  const [giftMsg, setGiftMsg] = useState('')

  useEffect(() => ecoOnChange(() => force((n) => n + 1)), [])
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const s = eco()
  const unlocked = towerLevelsUnlocked(now)
  const myLevel = Math.min(s.towerLevel + 1, unlocked)

  const openGift = () => {
    const r = rollGift()
    setGiftMsg(r ? `🎁 ${giftLabel(r)}` : 'لا توجد صناديق — اشترِ من المتجر أو احتل أول 3 مراكز!')
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3" dir="rtl">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="scorch-panel relative flex h-[92dvh] w-full max-w-md flex-col rounded-3xl p-4 rise-in">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl tracking-wide text-[#ffd479]">الأحداث والمسابقات</h2>
          <button onClick={onClose} className="scorch-chip h-9 w-9 rounded-full text-secondary/70 active:scale-95">✕</button>
        </div>
        <div className="mt-2"><Wallet s={s} /></div>

        <div className="mt-3 flex gap-1.5">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition active:scale-95 ${
                tab === id ? 'bg-[#ff7a1a] text-black' : 'scorch-chip text-secondary/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
          {tab === 'events' && (
            <EventsTab now={now} s={s} unlocked={unlocked} myLevel={myLevel}
              onPlayRace={onPlayRace} onPlayTower={() => onPlayTower(myLevel)} />
          )}
          {tab === 'missions' && <MissionsTab s={s} />}
          {tab === 'shop' && <ShopTab s={s} giftMsg={giftMsg} openGift={openGift} />}
          {tab === 'board' && <BoardTab now={now} s={s} />}
        </div>
      </div>
    </div>
  )
}

// ── events tab ───────────────────────────────────────────────────────────────
function EventsTab({ now, s, unlocked, myLevel, onPlayRace, onPlayTower }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="scorch-chip rounded-2xl px-3 py-2 text-[11px] text-secondary/70">
        ⏰ الأحداث تفتح <b className="text-[#ffd479]">يومين كل أسبوع: الخميس والجمعة</b>
        {!eventState(EVENTS[0], now).open && (
          <span> — يفتح بعد {fmtDuration(msUntilNextOpen(now))}</span>
        )}
      </div>
      {EVENTS.map((ev) => {
        const st = eventState(ev, now)
        return (
          <div key={ev.id} className="scorch-panel rounded-2xl p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{ev.icon}</span>
                <div>
                  <div className="text-[14px] font-bold" style={{ color: ev.color }}>{ev.name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-secondary/45">{ev.type}</div>
                </div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.open ? 'bg-emerald-500/20 text-emerald-300' : 'bg-black/40 text-secondary/50'}`}>
                {st.open ? (ev.windowed ? `مفتوح · يغلق ${fmtDuration(st.closesIn)}` : 'متاح دائمًا') : `مغلق · يفتح ${fmtDuration(st.opensIn)}`}
              </span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-secondary/75">{ev.desc}</p>
            <div className="mt-1 text-[10.5px] text-[#8FF0D8]/80">{ev.rewards}</div>
            {ev.id === 'towers' && (
              <div className="mt-2">
                {st.testDay && (
                  <div className="mb-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">
                    🧪 يوم اختبار — الـ Tower مفتوح النهاردة فقط، وبعدين يرجع خميس وجمعة
                  </div>
                )}
                <div className="flex justify-between text-[10px] text-secondary/50">
                  <span>المستويات المفتوحة: {unlocked}/100</span>
                  <span>أنت وصلت للمستوى {s.towerLevel}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                  <div className="h-full rounded-full bg-[#8FF0D8]" style={{ width: `${unlocked}%` }} />
                </div>
                <button
                  onClick={onPlayTower}
                  disabled={!st.open}
                  className="mt-2 w-full rounded-xl bg-[#8FF0D8] py-2.5 font-display text-lg text-black transition active:scale-95 disabled:opacity-40"
                >
                  {st.open ? `🗼 العب المستوى ${myLevel}` : 'يفتح الخميس والجمعة فقط'}
                </button>
              </div>
            )}
            {ev.id === 'race' && (
              <button
                onClick={onPlayRace}
                className="mt-2 w-full rounded-xl bg-[#FFC94D] py-2.5 font-display text-lg text-black transition active:scale-95"
              >
                🏁 ادخل السباق · {Math.round(raceDuration())} ثانية ×{s.starRank}⭐
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── missions tab ─────────────────────────────────────────────────────────────
function MissionsTab({ s }) {
  const m = currentMission()
  const intoCycle = s.missionsDone % MISSIONS_PER_STAR
  return (
    <div className="flex flex-col gap-2.5">
      <div className="scorch-panel rounded-2xl p-3 text-center">
        <div className="text-[11px] uppercase tracking-widest text-secondary/50">مضاعف النجوم</div>
        <div className="font-display text-4xl text-[#FFE066]">⭐ ×{s.starRank}</div>
        <div className="mt-1 text-[11px] text-secondary/70">
          مدة السباق الحالية: <b className="text-[#ffd479]">{raceDuration()} ثانية</b>
        </div>
        <div className="mt-2 flex justify-center gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-2.5 w-10 rounded-full ${i < intoCycle ? 'bg-[#FFE066]' : 'bg-black/50'}`} />
          ))}
        </div>
        <div className="mt-1 text-[10px] text-secondary/50">كل {MISSIONS_PER_STAR} مهمات = ⭐ تضاعف مدة السباق</div>
      </div>

      <div className="scorch-panel rounded-2xl p-3">
        <div className="text-[10px] uppercase tracking-widest text-secondary/50">المهمة الحالية</div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-2xl">{m.icon}</span>
          <div className="flex-1">
            <div className="text-[13px] font-semibold text-secondary">{m.label.replace('{n}', m.target)}</div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#8FF0D8] to-[#ffd479] transition-all"
                style={{ width: `${Math.min(100, (m.progress / m.target) * 100)}%` }}
              />
            </div>
          </div>
          <span className="font-display text-lg text-[#ffd479]">{m.progress}/{m.target}</span>
        </div>
        <div className="mt-1 text-[10px] text-secondary/50">المكافأة: {m.reward.coins} 🪙 + {m.reward.ep} 🎟️</div>
      </div>

      {s.log.length > 0 && (
        <div className="scorch-panel rounded-2xl p-3">
          <div className="text-[10px] uppercase tracking-widest text-secondary/50">آخر النشاطات</div>
          <div className="mt-1.5 flex flex-col gap-1">
            {s.log.slice(0, 6).map((l, i) => (
              <div key={i} className="text-[11px] text-secondary/70">{l}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── shop tab ─────────────────────────────────────────────────────────────────
function ShopTab({ s, giftMsg, openGift }) {
  const [msg, setMsg] = useState('')
  const say = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }

  const allHeroes = useMemo(() => [
    ...HEROES.map((h) => ({ id: h.id, name: h.name, nameAr: h.name, role: h.role, roleAr: h.role, base: true })),
    ...SHOP_HEROES,
  ], [])

  return (
    <div className="flex flex-col gap-2.5">
      {msg && <div className="rounded-xl bg-emerald-500/15 px-3 py-2 text-center text-[12px] text-emerald-300">{msg}</div>}

      {/* gift boxes */}
      <div className="scorch-panel flex items-center justify-between rounded-2xl p-3">
        <div>
          <div className="text-[13px] font-bold text-secondary">📦 صناديق الهدايا</div>
          <div className="text-[10.5px] text-secondary/55">عملات، نقاط، تقدّم مهمات — ومفاجآت</div>
        </div>
        <button
          onClick={() => { openGift(); }}
          disabled={s.gifts <= 0}
          className="rounded-xl bg-[#FFC94D] px-4 py-2 font-display text-base text-black transition active:scale-95 disabled:opacity-40"
        >
          افتح ({s.gifts})
        </button>
      </div>
      {giftMsg && <div className="rounded-xl bg-[#8FF0D8]/10 px-3 py-2 text-center text-[12px] text-[#8FF0D8]">{giftMsg}</div>}
      {s.gifts <= 0 && (
        <BuyBtn
          label={`شراء صندوق · 🪙${GIFT_BOX.cost.coins}`}
          afford={s.coins >= GIFT_BOX.cost.coins}
          onBuy={() => say(buyGiftBox() ? '✅ اشتريت صندوق هدية — افتحه!' : '❌ لا توجد عملات كافية')}
        />
      )}

      {/* race upgrades */}
      <div className="scorch-panel rounded-2xl p-3">
        <div className="text-[12px] font-bold text-[#FFC94D]">🏁 ترقيات السباق</div>
        <div className="mt-2 flex flex-col gap-2">
          {RACE_UPGRADES.map((u) => {
            const lvl = upgradeLevel(u.id)
            const maxed = lvl >= u.max
            const cost = maxed ? null : u.cost(lvl)
            return (
              <div key={u.id} className="flex items-center gap-2 rounded-xl bg-black/25 p-2">
                <span className="text-xl">{u.icon}</span>
                <div className="flex-1">
                  <div className="text-[12px] font-semibold text-secondary">{u.name} <span className="text-[#FFE066]">م{lvl}</span></div>
                  <div className="text-[10px] text-secondary/50">{u.desc} · {u.perLevel}</div>
                </div>
                {maxed ? (
                  <span className="text-[10px] font-bold text-emerald-300">الحد الأقصى</span>
                ) : (
                  <button
                    onClick={() => say(buyUpgrade(u.id, cost) ? `✅ ${u.name} → مستوى ${lvl + 1}` : '❌ لا توجد عملات كافية')}
                    disabled={s.coins < cost.coins || s.ep < cost.ep}
                    className="rounded-lg bg-[#ff7a1a] px-2.5 py-1.5 text-[10px] font-bold text-black active:scale-95 disabled:opacity-40"
                  >
                    🪙{cost.coins} 🎟️{cost.ep}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* heroes */}
      <div className="scorch-panel rounded-2xl p-3">
        <div className="text-[12px] font-bold text-[#8FF0D8]">🦸 الأبطال والترقيات</div>
        <div className="mt-2 flex flex-col gap-2">
          {allHeroes.map((h) => {
            const owned = ownsHero(h.id)
            const lvl = heroLevel(h.id)
            if (!owned) {
              return (
                <div key={h.id} className="flex items-center gap-2 rounded-xl bg-black/25 p-2">
                  <span className="text-xl">🔒</span>
                  <div className="flex-1">
                    <div className="text-[12px] font-semibold text-secondary">{h.nameAr || h.name} · {h.roleAr || h.role}</div>
                    <div className="text-[10px] text-secondary/50">{h.perk}</div>
                  </div>
                  <button
                    onClick={() => say(buyHero(h.id, h.cost) ? `✅ انضم ${h.nameAr || h.name} لفريقك!` : '❌ تحتاج عملات ونقاط أكثر')}
                    className="rounded-lg bg-[#8FF0D8] px-2.5 py-1.5 text-[10px] font-bold text-black active:scale-95"
                  >
                    🪙{h.cost.coins} 🎟️{h.cost.ep}
                  </button>
                </div>
              )
            }
            const cost = heroLevelCost(lvl)
            return (
              <div key={h.id} className="flex items-center gap-2 rounded-xl bg-black/25 p-2">
                <span className="text-xl">🦸</span>
                <div className="flex-1">
                  <div className="text-[12px] font-semibold text-secondary">{h.nameAr || h.name} <span className="text-[#FFE066]">م {lvl}</span></div>
                  <div className="text-[10px] text-secondary/50">سرعة +{Math.round((lvl - 1) * 3)}% · جمع +{Math.round((lvl - 1) * 4)}% · حرارة −{Math.round((lvl - 1) * 2)}%</div>
                </div>
                <button
                  onClick={() => say(buyHeroLevel(h.id, cost) ? `✅ ${h.nameAr || h.name} وصل للمستوى ${lvl + 1}` : '❌ لا توجد عملات كافية')}
                  className="rounded-lg bg-[#ff7a1a] px-2.5 py-1.5 text-[10px] font-bold text-black active:scale-95"
                >
                  ترقية 🪙{cost.coins}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function BuyBtn({ label, afford, onBuy }) {
  return (
    <button
      onClick={onBuy}
      disabled={!afford}
      className="rounded-xl bg-[#FFC94D] py-2 font-display text-base text-black transition active:scale-95 disabled:opacity-40"
    >
      {label}
    </button>
  )
}

// ── leaderboard tab ──────────────────────────────────────────────────────────
function BoardTab({ now, s }) {
  const rows = towerLeaderboard(now)
  return (
    <div className="flex flex-col gap-2.5">
      <div className="scorch-panel rounded-2xl p-3">
        <div className="text-[12px] font-bold text-[#8FF0D8]">🗼 متصدرين أبراج الميراج</div>
        <div className="mt-2 flex flex-col gap-1">
          {rows.map((r, i) => (
            <div
              key={i}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] ${
                r.you ? 'bg-[#FFE066]/15 text-[#FFE066]' : 'bg-black/25 text-secondary/75'
              }`}
            >
              <span>#{i + 1} {r.name}</span>
              <span className="font-display">المستوى {r.level}</span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 text-[10px] text-secondary/45">تُفتح 10 مستويات جديدة كل خميس وجمعة</div>
      </div>

      <div className="scorch-panel rounded-2xl p-3">
        <div className="text-[12px] font-bold text-[#FFC94D]">🏁 سجل السباقات</div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-black/25 p-2.5">
            <div className="font-display text-2xl text-[#ffd479]">{s.raceRuns}</div>
            <div className="text-[10px] text-secondary/50">سباقًا شاركت فيه</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5">
            <div className="font-display text-2xl text-[#ffd479]">{s.raceBest ? `#${s.raceBest}` : '—'}</div>
            <div className="text-[10px] text-secondary/50">أفضل مركز</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5">
            <div className="font-display text-2xl text-[#ffd479]">{s.towerLevel}</div>
            <div className="text-[10px] text-secondary/50">أعلى برج وصلت له</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2.5">
            <div className="font-display text-2xl text-[#ffd479]">{s.missionsDone}</div>
            <div className="text-[10px] text-secondary/50">مهمة مكتملة</div>
          </div>
        </div>
      </div>
    </div>
  )
}
