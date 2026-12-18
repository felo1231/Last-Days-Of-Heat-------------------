import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

const GUIDE_IMG = '/heat/guide.jpg'

const STEPS = [
  {
    id: 'move',
    title: 'المشي في الصحراء',
    body: 'اضغط أو اسحب على الشاشة للتحرك. الرمال واسعة — لا تضِع وقتك في العراء تحت الشمس.',
    action: 'جرّب أن تتخيّل مساراً نحو الظل',
    icon: '👆',
  },
  {
    id: 'gather',
    title: 'اجمع الموارد',
    body: 'امشِ فوق الصناديق والمخلفات لالتقاط الماء والخشب والقماش. كل مورد يساعدك على التكيّف مع الحر.',
    action: 'الماء أهم من الذهب هنا',
    icon: '📦',
  },
  {
    id: 'heat',
    title: 'راقب الحرارة والعطش',
    body: 'شريط الحرارة والعطش حياتك. موجات الحر والعواصف الرملية — كما في مناخ مصر — تجبرك على طلب الظل.',
    action: 'ادخل الظل أو الواحة فوراً عند الخطر',
    icon: '🌡️',
  },
  {
    id: 'craft',
    title: 'اصنع في الورشة',
    body: 'افتح «صنع» لبناء خيمة ومعدات تبريد. التكيّف = بقاء، مثل ترشيد الطاقة والماء في الواقع.',
    action: 'ابنِ أول مأوى مبكراً',
    icon: '🔧',
  },
  {
    id: 'eco',
    title: 'معلومة بيئية',
    body: 'أثناء اللعب تظهر نوافذ توعية (احتباس حراري، ترشيد، هوية مصرية). اقرأها — مربوطة ببقائك.',
    action: 'زر 🌱 من القائمة في أي وقت',
    icon: '🌱',
  },
  {
    id: 'egypt',
    title: 'هوية مصر · النيل',
    body: 'الخريطة مستوحاة من صحراء مصر والواحات وقرب النيل. أنت لا تلعب في فراغ — هذا درس مناخي محلي.',
    action: 'استكشف الواحة والمحطة الشمسية',
    icon: '🇪🇬',
  },
]

/**
 * Interactive onboarding guided by the desert explorer portrait.
 */
export default function InteractiveGuide({ onDone, onSkip }) {
  const [i, setI] = useState(0)
  const [checks, setChecks] = useState({})
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  const step = STEPS[i]
  const last = i >= STEPS.length - 1
  const progress = useMemo(() => ((i + 1) / STEPS.length) * 100, [i])

  if (!host || !step) return null

  const toggle = () => setChecks((c) => ({ ...c, [step.id]: !c[step.id] }))

  const next = () => {
    if (!last) setI((n) => n + 1)
    else onDone?.()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[88] flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)', background: 'rgba(8,5,3,0.92)' }}
      dir="rtl"
    >
      <div
        className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl scorch-panel md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
      >
        {/* hero banner */}
        <div className="relative h-44 w-full overflow-hidden bg-[#2a1a0e] sm:h-52">
          <img
            src={GUIDE_IMG}
            alt="الدليل"
            className="h-full w-full object-cover object-[center_20%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,8,5,0.15) 0%, rgba(12,8,5,0.92) 100%)',
            }}
          />
          <div className="absolute bottom-3 right-4 left-4">
            <div className="text-[10px] text-emerald-300/90">🇪🇬 دليل تفاعلي · محاكاة مناخية</div>
            <div className="font-display text-2xl text-secondary">رامي — دليل الكثبان</div>
            <div className="text-[11px] text-secondary/60">نفس المستكشف الذي يظهر في قصة الفيديو</div>
          </div>
        </div>

        <div className="overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>

          <div className="flex items-start gap-3">
            <span className="text-3xl">{step.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] text-secondary/45">
                خطوة {i + 1} من {STEPS.length}
              </div>
              <div className="font-display text-xl text-primary">{step.title}</div>
              <p className="mt-2 text-[13.5px] leading-7 text-secondary/80">{step.body}</p>
              <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-[12px] text-primary/95">
                💡 {step.action}
              </div>
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[12px] text-secondary/70">
            <input type="checkbox" checked={!!checks[step.id]} onChange={toggle} className="h-4 w-4 accent-orange-400" />
            فهمت هذه الخطوة — جاهز للمتابعة
          </label>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => onSkip?.() || onDone?.()}
              className="flex-1 rounded-xl border border-white/15 py-3 text-[12px] text-secondary/50 active:scale-[0.98]"
            >
              تخطي الدليل
            </button>
            <button
              type="button"
              onClick={next}
              disabled={!checks[step.id] && !last}
              className="flex-[1.5] rounded-xl py-3 font-display text-lg tracking-wider text-black active:scale-[0.98] disabled:opacity-40"
              style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
            >
              {last ? 'ابدأ المحاكاة' : 'التالي'}
            </button>
          </div>
          {last && (
            <button
              type="button"
              onClick={onDone}
              className="mt-2 w-full rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-3 text-[13px] text-emerald-200 active:scale-[0.98]"
            >
              نعم — أنا جاهز للبقاء تحت الشمس
            </button>
          )}
        </div>
      </div>
    </div>,
    host,
  )
}
