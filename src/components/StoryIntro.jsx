import { useState } from 'react'
import { createPortal } from 'react-dom'
import { markStorySeen } from '../lib/mail'
import { PROJECT_TAGLINE } from '../game/data/climate'

const PAGES = [
  {
    icon: '🇪🇬',
    title: 'من الهضاب إلى النيل',
    text:
      'قديماً عاش الناس على المرتفعات. ثم نزلوا واستقروا في أرض مصر — صحراء وواحات، وقريباً من نهر النيل شريان الحياة. هذه المحاكاة مستوحاة من تلك الهوية: شمس قاسية، رمال، وماء نادر.',
  },
  {
    icon: '🌡️',
    title: 'الاحتباس الحراري',
    text:
      'اليوم يرتفع متوسط حرارة الأرض بسبب غازات الدفيئة. موجات الحر أطول، والعواصف الرملية أعنف، والماء أثمن. ما تعيشه هنا ليس خيالاً بعيداً عن واقع المناخ في مصر والمنطقة.',
  },
  {
    icon: '🏜️',
    title: 'محاكاة… لا ترفيه فقط',
    text:
      '«أيام الحر الأخيرة» محاكاة تفاعلية للتوعية بمخاطر التغيرات المناخية. كل قرار (ظل، ماء، طاقة، مأوى) يدرّبك على التكيّف — كما يحتاج مجتمعنا للوعي والترشيد.',
  },
  {
    icon: '🤝',
    title: 'رسالة للمجتمع',
    text:
      'اهدف للبقاء… وتذكّر: ترشيد الطاقة والماء، والتشجير، والطاقة النظيفة، تحمي مصر من حرٍ أشد. اقرأ «معلومة بيئية» أثناء اللعب، وصندوق البريد للقصص والدروس.',
  },
]

export default function StoryIntro({ onDone }) {
  const [i, setI] = useState(0)
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null
  const page = PAGES[i]
  const last = i >= PAGES.length - 1

  const finish = () => {
    markStorySeen()
    onDone?.()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)', background: 'rgba(8,5,3,0.94)' }}
      dir="rtl"
    >
      <div
        className="relative w-full overflow-hidden rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.2rem)] rise-in md:max-w-md md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="text-center text-[10px] text-emerald-300/80">🇪🇬 محاكاة توعوية · هوية مصرية</div>
        <div className="mt-1 text-center font-display text-2xl tracking-wider text-secondary">أيام الحر الأخيرة</div>
        <div className="mt-1 text-center text-[11px] leading-5 text-secondary/50">{PROJECT_TAGLINE}</div>

        <div className="mt-5 rounded-2xl border border-primary/25 bg-black/35 px-4 py-5 text-center">
          <div className="text-4xl">{page.icon}</div>
          <div className="mt-2 font-display text-xl text-primary">{page.title}</div>
          <div className="mt-3 text-[13.5px] leading-7 text-secondary/80">{page.text}</div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {PAGES.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-6 bg-primary' : 'w-1.5 bg-white/20'}`}
            />
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          {!last ? (
            <>
              <button
                onClick={finish}
                className="flex-1 rounded-xl border border-white/15 py-3 text-[12px] text-secondary/55 active:scale-[0.98]"
              >
                تخطي
              </button>
              <button
                onClick={() => setI((n) => n + 1)}
                className="flex-[1.4] rounded-xl py-3 font-display text-lg tracking-wider text-black active:scale-[0.98]"
                style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
              >
                التالي
              </button>
            </>
          ) : (
            <button
              onClick={finish}
              className="w-full rounded-xl py-3.5 font-display text-xl tracking-wider text-black active:scale-[0.98]"
              style={{ background: 'linear-gradient(160deg,#6ee7b7,#ffb15c)' }}
            >
              ابدأ المحاكاة الواعية
            </button>
          )}
        </div>
      </div>
    </div>,
    host,
  )
}
