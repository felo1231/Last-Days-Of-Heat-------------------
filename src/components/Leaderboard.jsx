import { useState } from 'react'
import { createPortal } from 'react-dom'
import { rankFor } from '../game/data/config'
import { readName, readRuns, readScavengers } from '../lib/ledger'

export default function Leaderboard({ onClose }) {
  const [tab, setTab] = useState('runs')
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null
  const runs = readRuns()
  const scavengers = readScavengers()
  const myName = readName()

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }} dir="rtl"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">
              {tab === 'runs' ? 'سجل الناجين' : 'لوحة الملتقطين'}
            </div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-secondary/40">
              {tab === 'runs' ? 'أعلى النقاط على هذا الجهاز' : 'أكثر موارد في جولة واحدة'}
            </div>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95">
            ✕
          </button>
        </div>

        <div className="mb-3 flex gap-2">
          <button
            onClick={() => setTab('runs')}
            className={`flex-1 rounded-xl border py-2 font-display text-[13px] tracking-wider active:scale-[0.98] ${
              tab === 'runs' ? 'border-primary/50 bg-primary/15 text-primary' : 'border-white/10 bg-white/[0.03] text-secondary/60'
            }`}
          >
            أفضل الجولات
          </button>
          <button
            onClick={() => setTab('scav')}
            className={`flex-1 rounded-xl border py-2 font-display text-[13px] tracking-wider active:scale-[0.98] ${
              tab === 'scav' ? 'border-primary/50 bg-primary/15 text-primary' : 'border-white/10 bg-white/[0.03] text-secondary/60'
            }`}
          >
            كبار الملتقطين
          </button>
        </div>

        {tab === 'runs' && (
          <>
            {runs.length === 0 && (
              <div className="py-10 text-center">
                <div className="mb-2 text-3xl">🏜️</div>
                <div className="text-[12px] text-secondary/55">لا ناجين مسجّلين بعد. كن أول من يصمد يوماً.</div>
              </div>
            )}
            <div className="space-y-1.5">
              {runs.map((r, i) => {
                const rank = rankFor(Number(r.score) || 0)
                const mine = myName && r.name === myName
                return (
                  <div
                    key={r.id || i}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                      i === 0
                        ? 'border-primary/50 bg-primary/10'
                        : mine
                          ? 'border-secondary/25 bg-white/[0.06]'
                          : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <span className="w-6 font-display text-lg text-primary/80">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-[15px] tracking-wide text-secondary">
                        {r.name || 'Nameless'}
                        {mine && <span className="ml-1.5 text-[8px] uppercase tracking-[0.15em] text-primary/70">you</span>}
                      </div>
                      <div className="text-[9.5px] uppercase tracking-[0.12em] text-secondary/40">
                        {r.hero || 'Survivor'} · Day {r.day ?? 1} · {Math.floor((r.seconds || 0) / 60)}m · {r.zones ?? 0}/6 zones
                        {r.gathered ? ` · ${r.gathered} scavenged` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg leading-none text-primary">{r.score}</div>
                      <div className="text-[7.5px] uppercase tracking-[0.12em]" style={{ color: rank.color }}>
                        {rank.name}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {tab === 'scav' && (
          <>
            {scavengers.length === 0 && (
              <div className="py-10 text-center">
                <div className="mb-2 text-3xl">📦</div>
                <div className="text-[12px] text-secondary/55">No scavenger records yet. Haul supplies and submit your run.</div>
              </div>
            )}
            <div className="space-y-1.5">
              {scavengers.map((r, i) => {
                const mine = myName && r.name === myName
                return (
                  <div
                    key={r.id || i}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                      i === 0
                        ? 'border-emerald-400/45 bg-emerald-400/10'
                        : mine
                          ? 'border-secondary/25 bg-white/[0.06]'
                          : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <span className="w-6 font-display text-lg text-emerald-300/90">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-[15px] tracking-wide text-secondary">
                        {r.name || 'Nameless'}
                        {mine && <span className="ml-1.5 text-[8px] uppercase tracking-[0.15em] text-primary/70">you</span>}
                      </div>
                      <div className="text-[9.5px] uppercase tracking-[0.12em] text-secondary/40">
                        {r.hero || 'Survivor'} · {r.gathered || 0} picks
                        {r.water ? ` · 💧${r.water}` : ''}
                        {r.metal ? ` · 🔩${r.metal}` : ''}
                        {r.wood ? ` · 🪵${r.wood}` : ''}
                        {r.tech ? ` · ⚙️${r.tech}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg leading-none text-emerald-300">{r.resources}</div>
                      <div className="text-[7.5px] uppercase tracking-[0.12em] text-secondary/40">resources</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>,
    host,
  )
}
