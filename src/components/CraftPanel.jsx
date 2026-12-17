import { createPortal } from 'react-dom'
import { RECIPES } from '../game/data/config'

const ICONS = { water: '💧', wood: '🪵', metal: '🔩', fabric: '🧵', food: '🍖', tech: '⚙️' }

function cost(rec, mul) {
  const out = {}
  for (const [k, v] of Object.entries(rec.cost)) out[k] = Math.max(1, Math.round(v * (mul || 1)))
  return out
}

export default function CraftPanel({ hud, onCraft, onClose, feedback }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null
  const mul = hud?.craftMul || 1
  const inv = hud?.inv || {}
  const gear = hud?.gear || {}
  const tier = hud?.tier || 0
  const broken = hud?.broken

  const canAfford = (rec) => Object.entries(cost(rec, mul)).every(([k, v]) => (inv[k] || 0) >= v)

  const isBuilt = (rec) => {
    if (rec.kind === 'gear') return !!gear[rec.id]
    if (rec.kind === 'shelter') return tier >= rec.tier
    if (rec.id === 'repair') return !broken
    return false
  }

  const section = (title, kind) => {
    const list = RECIPES.filter((r) => r.kind === kind)
    return (
      <div className="mb-4">
        <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-primary/70">{title}</div>
        <div className="space-y-2">
          {list.map((rec) => {
            const c = cost(rec, mul)
            const built = isBuilt(rec)
            const afford = kind === 'instant' ? true : canAfford(rec)
            const isBroken = rec.id === broken
            return (
              <button
                key={rec.id}
                disabled={built}
                onClick={() => onCraft(rec.id)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.985] ${
                  built
                    ? 'border-emerald-400/25 bg-emerald-400/5 opacity-60'
                    : afford
                      ? 'border-primary/30 bg-white/[0.04] hover:bg-white/[0.08]'
                      : 'border-white/10 bg-white/[0.015] opacity-55'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-lg leading-none">{rec.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[15px] tracking-wide text-secondary">{rec.name}</span>
                      {built ? (
                        <span className="text-[9px] uppercase tracking-widest text-emerald-300">مبني</span>
                      ) : (
                        <span className="flex shrink-0 gap-1.5">
                          {Object.entries(c).map(([k, v]) => (
                            <span
                              key={k}
                              className={`font-display text-[10px] ${
                                (inv[k] || 0) >= v ? 'text-secondary/80' : 'text-red-300/80'
                              }`}
                            >
                              {ICONS[k]} {inv[k] || 0}/{v}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10.5px] leading-snug text-secondary/50">{rec.desc}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[8.5px] uppercase tracking-[0.12em] text-primary/80">
                        {rec.effect}
                      </span>
                      {isBroken && (
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[8.5px] uppercase tracking-[0.12em] text-red-300">
                          مكسور
                        </span>
                      )}
                      {rec.kind === 'gear' && gear[rec.id] && !isBroken && (
                        <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[8.5px] uppercase tracking-[0.12em] text-emerald-300/80">
                          Online
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">ورشة الصنع</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-secondary/40">
              خردة → معدات بقاء{mul < 1 ? ' · أرخص لحرفتك' : ''}
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95"
          >
            ✕
          </button>
        </div>

        {feedback && (
          <div className="mb-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] text-primary">
            {feedback}
          </div>
        )}

        {broken && (
          <div className="mb-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
            {broken} خارج الخدمة. أصلحها بالأسفل وإلا تبقى ميتة.
          </div>
        )}

        {section('حقيبة الميدان', 'instant')}
        {section('مأوى', 'shelter')}
        {section('معدات التبريد', 'gear')}

        <div className="pt-1 text-center text-[9.5px] uppercase tracking-[0.14em] text-secondary/30">
          المآوي تُنصب حيث تقف
        </div>
      </div>
    </div>,
    host,
  )
}
