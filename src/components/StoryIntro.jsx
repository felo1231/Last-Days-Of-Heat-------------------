import { useState } from 'react'
import { createPortal } from 'react-dom'
import { markStorySeen } from '../lib/mail'

const PAGES = [
  {
    icon: '⛰️',
    title: 'أيام الهضاب',
    text:
      'في زمنٍ بعيد، عاش الإنسان على الهضاب والمرتفعات — حيث الهواء أبرد، والظل أطول، والينابيع أقرب من نار الشمس.',
  },
  {
    icon: '👣',
    title: 'النزول من فوق',
    text:
      'ثم قرروا النزول. بحثاً عن أرض أوسع، وزرعٍ، وحياةٍ أقرب للنهر… هبطت القوافل من القمم إلى السهل الحار.',
  },
  {
    icon: '🏜️',
    title: 'الصحراء… والنيل',
    text:
      'استقروا في الصحراء، قريباً من نهر النيل. الرمال امتدت، والواحات صارت نادرة، والشمس صارت عدواً لا ينام.',
  },
  {
    icon: '🔥',
    title: 'أيام الحر الأخيرة',
    text:
      'الآن أنت هنا — ناجٍ في أرضٍ تحترق. اجمع، اصنع، وابنِ ظلاً. كل يوم إضافي… انتصار.',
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
    >
      <div
        className="relative w-full overflow-hidden rounded-t-3xl scorch-panel p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.2rem)] rise-in md:max-w-md md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="text-center text-[10px] uppercase tracking-[0.28em] text-primary/70">قصة العالم</div>
        <div className="mt-1 text-center font-display text-3xl tracking-wider text-secondary">أيام الحر الأخيرة</div>

        <div className="mt-5 rounded-2xl border border-primary/25 bg-black/35 px-4 py-5 text-center">
          <div className="text-4xl">{page.icon}</div>
          <div className="mt-2 font-display text-xl text-primary">{page.title}</div>
          <div className="mt-3 text-[13.5px] leading-7 text-secondary/80" dir="rtl">
            {page.text}
          </div>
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
              style={{ background: 'linear-gradient(160deg,#ffd479,#ff7a1a)' }}
            >
              ابدأ البقاء
            </button>
          )}
        </div>
      </div>
    </div>,
    host,
  )
}
