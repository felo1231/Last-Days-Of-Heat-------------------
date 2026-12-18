import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markStorySeen } from '../lib/mail'
import { PROJECT_TAGLINE } from '../game/data/climate'
import InteractiveGuide from './InteractiveGuide'

const STORY_VIDEO = '/heat/story.mp4'
const GUIDE_IMG = '/heat/guide.jpg'

/**
 * 1) فيديو قصة يقدمه المستكشف
 * 2) ثم دليل تفاعلي بنفس الشخصية
 */
export default function StoryIntro({ onDone }) {
  const [phase, setPhase] = useState('video') // video | guide
  const [ended, setEnded] = useState(false)
  const videoRef = useRef(null)
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    const play = () => v.play().catch(() => {})
    play()
  }, [phase])

  if (!host) return null

  const finishAll = () => {
    markStorySeen()
    onDone?.()
  }

  if (phase === 'guide') {
    return (
      <InteractiveGuide
        onDone={finishAll}
        onSkip={finishAll}
      />
    )
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)', background: 'rgba(6,4,2,0.96)' }}
      dir="rtl"
    >
      <div
        className="relative w-full overflow-hidden rounded-t-3xl scorch-panel md:max-w-lg md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1rem)' }}
      >
        <div className="px-4 pt-4 text-center">
          <div className="text-[10px] text-emerald-300/85">🇪🇬 قصة العالم · فيديو</div>
          <div className="font-display text-2xl text-secondary">أيام الحر الأخيرة</div>
          <div className="mt-1 text-[11px] leading-5 text-secondary/50">{PROJECT_TAGLINE}</div>
        </div>

        <div className="relative mx-3 mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
          <video
            ref={videoRef}
            src={STORY_VIDEO}
            className="aspect-video w-full bg-black object-cover"
            playsInline
            controls
            onEnded={() => setEnded(true)}
          />
          <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-2 rounded-full bg-black/55 px-2 py-1">
            <img src={GUIDE_IMG} alt="" className="h-8 w-8 rounded-full object-cover object-top" />
            <span className="text-[10px] text-secondary/90">رامي يروي القصة</span>
          </div>
        </div>

        <div className="space-y-2 p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
          <p className="text-center text-[12px] leading-6 text-secondary/65">
            شاهد القصة ثم ادخل <strong className="text-secondary/85">الدليل التفاعلي</strong> مع نفس المستكشف
            لتتعلّم كيف تنجو… وكيف تخدم التوعية المناخية.
          </p>
          {/* fix accidental english */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPhase('guide')}
              className="flex-1 rounded-xl border border-white/15 py-3 text-[12px] text-secondary/55 active:scale-[0.98]"
            >
              تخطي الفيديو
            </button>
            <button
              type="button"
              onClick={() => setPhase('guide')}
              className="flex-[1.6] rounded-xl py-3 font-display text-lg tracking-wider text-black active:scale-[0.98]"
              style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
            >
              {ended ? 'ابدأ الدليل التفاعلي' : 'متابعة للدليل'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    host,
  )
}
