import { createPortal } from 'react-dom'
import { EGYPT_IDENTITY, PROJECT_SUB, PROJECT_TAGLINE } from '../game/data/climate'

/**
 * شاشة واضحة للجنة التحكيم: توعية مناخية · خدمة مجتمع · هوية مصرية
 */
export default function MissionPanel({ onClose }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      dir="rtl"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2.5rem)' }}
      >
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] text-emerald-300/85">🇪🇬 للجنة التحكيم · رسالة المشروع</div>
            <div className="font-display text-2xl tracking-wide text-secondary">أيام الحر الأخيرة</div>
            <div className="mt-1 text-[12px] leading-6 text-secondary/65">{PROJECT_TAGLINE}</div>
          </div>
          <button onClick={onClose} className="h-10 w-10 shrink-0 rounded-full border border-white/15 text-secondary/70 active:scale-95">
            ✕
          </button>
        </div>

        <div className="space-y-2.5">
          <section className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-3">
            <div className="font-display text-[16px] text-emerald-200">1) خدمة المجتمع</div>
            <p className="mt-1.5 text-[12.5px] leading-6 text-secondary/80">
              ليست لعبة ترفيه فقط. هذه <strong className="text-secondary">محاكاة تفاعلية للتوعية</strong> بمخاطر
              الاحتباس الحراري والتغيرات المناخية. النجاة تحت الحر الشديد = درس عملي عن التكيّف والترشيد،
              قابل للنقاش في المدرسة والبيت والمجتمع.
            </p>
          </section>

          <section className="rounded-2xl border border-primary/30 bg-primary/10 px-3.5 py-3">
            <div className="font-display text-[16px] text-primary">2) لمسة تعليمية داخل اللعب</div>
            <p className="mt-1.5 text-[12.5px] leading-6 text-secondary/80">
              نوافذ <strong className="text-secondary">«معلومة بيئية»</strong> تظهر أثناء الجولة (موجة حر، عاصفة،
              يوم جديد، واحة، طاقة شمسية) وتربط النصيحة بقدرة اللاعب على البقاء: ظل، ماء، ترشيد طاقة، تشجير،
              وأسباب ارتفاع الحرارة. من القائمة: زر 🌱 في أي وقت.
            </p>
          </section>

          <section className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-3">
            <div className="font-display text-[16px] text-amber-200">3) {EGYPT_IDENTITY.title}</div>
            <p className="mt-1.5 text-[12.5px] leading-6 text-secondary/80">{PROJECT_SUB}</p>
            <ul className="mt-2 list-disc space-y-1 pr-4 text-[12px] leading-6 text-secondary/75">
              {EGYPT_IDENTITY.lines.map((line) => (
                <li key={line.slice(0, 24)}>{line}</li>
              ))}
            </ul>
          </section>
        </div>

        <p className="mt-3 text-center text-[11px] text-secondary/45">
          القصة تُعرض كفيديو يقدمه المستكشف، ثم دليل تفاعلي خطوة بخطوة.
        </p>
        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl py-3.5 font-display text-lg tracking-wider text-black active:scale-[0.98]"
          style={{ background: 'linear-gradient(160deg,#6ee7b7,#ffb15c)' }}
        >
          حسناً — ابدأ المحاكاة
        </button>
      </div>
    </div>,
    host,
  )
}
