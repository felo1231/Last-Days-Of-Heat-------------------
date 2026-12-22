import { useState } from 'react'
import { createPortal } from 'react-dom'
import { leaveCache, readName, saveName, saveRun } from '../lib/ledger'

export default function DeathPanel({ final, onRestart, onBoard, onMenu, revivesUsed = 0, onRevive, onSubmitted }) {
  const [name, setName] = useState(() => readName())
  const [sent, setSent] = useState(false)
  const [cacheState, setCacheState] = useState('idle')

  if (!final) return null
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  const submit = () => {
    if (sent) return
    const nm = name.trim().slice(0, 18) || 'بلا اسم'
    saveName(nm)
    saveRun({
      name: nm,
      score: final.score,
      hero: final.hero,
      day: final.day,
      seconds: final.seconds,
      zones: final.zones,
      gathered: final.gathered || 0,
      resources: final.resourceTotal || 0,
      resourceTotal: final.resourceTotal || 0,
      resGained: final.resGained || {},
      objectives: final.objectives || 0,
    })
    setSent(true)
    if (onSubmitted) onSubmitted()
  }

  const dropCache = () => {
    if (cacheState !== 'idle') return
    const loot = {}
    for (const [k, v] of Object.entries(final.leftover || {})) {
      const n = Math.min(3, Math.max(0, Math.round(Number(v) || 0)))
      if (n > 0) loot[k] = n
    }
    if (!Object.keys(loot).length) loot.water = 1
    leaveCache({
      hero: final.hero,
      name: name.trim().slice(0, 18) || 'ناجٍ',
      x: final.x,
      y: final.y,
      day: final.day,
      loot,
    })
    setCacheState('done')
  }

  const stats = [
    ['البقاء', `${Math.floor(final.seconds / 60)}m ${final.seconds % 60}s`],
    ['أيام', final.day],
    ['مناطق', `${final.zones}/6`],
    ['جُمع', final.gathered],
    ['موارد', final.resourceTotal ?? 0],
    ['صناديق', final.drops ?? 0],
  ]
  const freeLeft = revivesUsed < 1

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.2rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-5"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <button
          type="button"
          onClick={onMenu}
          aria-label="القائمة الرئيسية"
          className="absolute left-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/40 text-lg text-secondary/80 active:scale-95"
        >
          ✕
        </button>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-[0.3em] text-primary/70">انتهت الجولة</div>
          <div className="mt-0.5 font-display text-4xl tracking-wider text-secondary">{final.cause}</div>
          <div className="mt-1 text-[11px] text-secondary/50">
            {final.hero} · {final.heroRole} · {final.zone}
          </div>
        </div>

        <div className="my-4 flex items-center justify-center gap-2">
          <span className="font-display text-5xl leading-none text-primary">{final.score}</span>
          <span className="mt-3 text-[9px] uppercase tracking-[0.2em] text-secondary/40">نقطة</span>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-[9px] uppercase tracking-[0.16em]">
          <span className="rounded-full px-2.5 py-1" style={{ color: final.rank?.color, background: 'rgba(255,255,255,0.06)' }}>
            {final.rank?.name || 'مبتدئ'}
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-secondary/55">
            Objectives {final.objectives ?? 0}/{final.objTotal ?? 10}
          </span>
          {final.newBest ? (
            <span className="rounded-full bg-primary/20 px-2.5 py-1 text-primary">رقم قياسي جديد</span>
          ) : (
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-secondary/55">الأفضل {final.best ?? 0}</span>
          )}
        </div>

        {freeLeft ? (
          <button
            onClick={onRevive}
            className="mb-4 w-full rounded-2xl border border-primary/40 bg-primary/10 px-3 py-3 text-left active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="font-display tracking-wider text-primary">سراب الحر</span>
              <span>☀️</span>
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-secondary/55">
              فرصة ثانية مجانية. الحر يعيد لك قليلاً من الحياة — ثم يختفي.
            </div>
          </button>
        ) : (
          <div className="mb-4 rounded-2xl border border-white/10 px-3 py-2 text-[11px] text-secondary/40">
            السراب استُهلك في هذه الجولة.
          </div>
        )}

        <div className="mb-4 grid grid-cols-5 gap-1.5">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-lg border border-white/10 bg-white/[0.03] px-1 py-1.5 text-center">
              <div className="font-display text-base leading-tight text-secondary">{v}</div>
              <div className="mt-0.5 text-[7.5px] uppercase tracking-[0.1em] text-secondary/40">{k}</div>
            </div>
          ))}
        </div>

        <div className="mb-3">
          <button
            onClick={dropCache}
            disabled={cacheState !== 'idle'}
            className={`w-full rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.99] ${
              cacheState === 'done'
                ? 'border-emerald-400/35 bg-emerald-400/10'
                : 'border-primary/25 bg-white/[0.03] hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[13px] tracking-wide text-secondary">
                {cacheState === 'done' ? 'تم ترك المخبأ ✓' : 'اترك مخبأً هنا'}
              </span>
              <span className="text-base">📦</span>
            </div>
            <div className="mt-0.5 text-[10px] leading-snug text-secondary/45">
              {cacheState === 'done'
                ? 'جولتك التالية قد تعثر على ما تركته.'
                : 'اترك المؤن حيث سقطت. تنتظر الناجي التالي — حتى أنت.'}
            </div>
          </button>
        </div>

        {!sent ? (
          <div className="mb-3">
            <div className="mb-1.5 text-[9.5px] uppercase tracking-[0.18em] text-secondary/45">
              سجّل هذه الجولة في سجل الناجين
            </div>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك"
                maxLength={18}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[13px] text-secondary placeholder:text-secondary/25 outline-none focus:border-primary/60"
              />
              <button
                onClick={submit}
                className="rounded-xl px-4 font-display tracking-wider text-black"
                style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
              >
                إرسال
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-center text-[11px] text-emerald-200">
            تم التسجيل. جولتك في السجل.
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBoard}
              className="flex-1 rounded-xl border border-white/15 py-3 font-display tracking-wider text-secondary/80 active:scale-[0.98]"
            >
              السجل
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex-[1.4] rounded-xl py-3 font-display text-lg tracking-wider text-black active:scale-[0.98]"
              style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
            >
              عِش من جديد
            </button>
          </div>
          <button
            type="button"
            onClick={onMenu}
            className="w-full rounded-xl border border-primary/40 bg-primary/10 py-3.5 font-display text-lg tracking-wider text-primary active:scale-[0.98]"
          >
            🏠 القائمة الرئيسية
          </button>
        </div>
      </div>
    </div>,
    host,
  )
}
