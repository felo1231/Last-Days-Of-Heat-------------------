import { createPortal } from 'react-dom'
import MiniMap from './MiniMap'
import { ZONES } from '../game/data/config'

export default function MapPanel({ hud, onClose }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host || !hud) return null
  const seen = new Set(hud.zonesSeen || [])
  const regions = ZONES.filter((z) => z.r > 0)

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }} dir="rtl"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-2xl md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2.5rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">خريطة مصر — الخراب والواحات</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-secondary/40">
              {seen.size}/6 مناطق (صحراء · واحة · نيل رمزي) · {hud.drops?.length ? `${hud.drops.length} صندوق قريب` : 'لا صناديق قريبة'}
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95"
          >
            ✕
          </button>
        </div>

        <div className="mb-3 overflow-hidden rounded-2xl border border-primary/25 bg-black/40">
          <div className="aspect-square w-full">
            <MiniMap hud={hud} detailed />
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-3 text-[9px] uppercase tracking-[0.14em] text-secondary/50">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-white ring-2 ring-primary" /> أنت
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[#8ff0d8]" /> صندوق إمداد
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#ffb066]/70" /> أنتr shelter
          </span>
        </div>

        <div className="space-y-1.5">
          {regions.map((z) => {
            const found = seen.has(z.id)
            return (
              <div
                key={z.id}
                className={`rounded-xl border px-3 py-2 ${
                  found ? 'border-primary/25 bg-white/[0.04]' : 'border-white/10 bg-white/[0.015] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[14px] tracking-wide text-secondary">{z.name}</span>
                  <span className={`text-[8.5px] uppercase tracking-[0.16em] ${found ? 'text-emerald-300' : 'text-secondary/35'}`}>
                    {found ? 'charted' : 'unexplored'}
                  </span>
                </div>
                <div className="mt-0.5 text-[10.5px] leading-snug text-secondary/50">
                  {found ? z.blurb : 'Not yet charted — walk into it to reveal the ground.'}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>,
    host,
  )
}
