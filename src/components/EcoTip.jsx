import { createPortal } from 'react-dom'
import { markTipSeen } from '../game/data/climate'

/**
 * نافذة «معلومة بيئية» أثناء اللعب أو من القائمة
 */
export default function EcoTip({ tip, onClose, pausedLabel = true }) {
  if (!tip) return null
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  const close = () => {
    markTipSeen(tip.id)
    onClose?.()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      dir="rtl"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.2rem)] rise-in md:max-w-md md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2.5rem)' }}
      >
        <div className="text-center text-[10px] tracking-[0.2em] text-emerald-300/80">معلومة بيئية · توعية مناخية</div>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="text-3xl">{tip.icon}</span>
          <div className="font-display text-2xl tracking-wide text-secondary">{tip.title}</div>
        </div>
        {pausedLabel && (
          <div className="mt-1 text-center text-[10px] text-secondary/40">اللعبة متوقفة مؤقتاً أثناء المعلومة</div>
        )}

        <div className="mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-400/5 px-4 py-3 text-[13.5px] leading-7 text-secondary/85">
          {tip.body}
        </div>
        {tip.link && (
          <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-[12px] leading-6 text-primary/95">
            <span className="font-semibold">🔗 ربط بالبقاء في المحاكاة: </span>
            {tip.link}
          </div>
        )}

        <button
          onClick={close}
          className="mt-5 w-full rounded-xl py-3.5 font-display text-lg tracking-wider text-black active:scale-[0.98]"
          style={{ background: 'linear-gradient(160deg,#6ee7b7,#34d399)' }}
        >
          فهمت — أكمل النجاة
        </button>
      </div>
    </div>,
    host,
  )
}
