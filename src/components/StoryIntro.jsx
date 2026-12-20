import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markStorySeen } from '../lib/mail'
import { PROJECT_TAGLINE } from '../game/data/climate'
import InteractiveGuide from './InteractiveGuide'

const STORY_CANDIDATES = {
  portrait: ['/heat/story_vertical.mp4', '/heat/story.mp4', '/heat/story.wav', '/heat/story.m4a', '/heat/story.mp3'],
  landscape: ['/heat/story.mp4', '/heat/story_vertical.mp4', '/heat/story.wav', '/heat/story.m4a', '/heat/story.mp3'],
}
const GUIDE_IMG = '/heat/guide.jpg'

/**
 * 1) قصة فيديو/صوت
 * 2) دليل تفاعلي
 * تُعرض لكل ضيف/حساب جديد (مفتاح per-user في mail.js)
 */
export default function StoryIntro({ onDone, session }) {
  const [phase, setPhase] = useState('video') // video | guide
  const [ended, setEnded] = useState(false)
  const [src, setSrc] = useState(STORY_CANDIDATES.landscape[0])
  const [mediaKind, setMediaKind] = useState('video') // video | audio
  const [portrait, setPortrait] = useState(false)
  const videoRef = useRef(null)
  const audioRef = useRef(null)
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null

  // pick first existing media (HEAD)
  useEffect(() => {
    let cancelled = false
    let selection = 0
    const orientation = window.matchMedia('(orientation: portrait)')
    const chooseMedia = async () => {
      const currentSelection = ++selection
      const isPortrait = orientation.matches
      setPortrait(isPortrait)
      const candidates = isPortrait ? STORY_CANDIDATES.portrait : STORY_CANDIDATES.landscape
      for (const url of candidates) {
        try {
          const r = await fetch(url, { method: 'HEAD', cache: 'no-store' })
          if (r.ok) {
            if (cancelled || currentSelection !== selection) return
            setSrc(url)
            const audio = /\.(m4a|mp3|wav|ogg)(\?|$)/i.test(url)
            setMediaKind(audio ? 'audio' : 'video')
            return
          }
        } catch {
          /* try next */
        }
      }
    }
    orientation.addEventListener('change', chooseMedia)
    chooseMedia()
    return () => {
      cancelled = true
      orientation.removeEventListener('change', chooseMedia)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'video') return
    const el = mediaKind === 'audio' ? audioRef.current : videoRef.current
    if (!el) return
    el.load()
    const play = () => el.play().catch(() => {})
    play()
  }, [phase, src, mediaKind])

  if (!host) return null

  const finishAll = () => {
    markStorySeen(session)
    onDone?.()
  }

  if (phase === 'guide') {
    return <InteractiveGuide onDone={finishAll} onSkip={finishAll} />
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
          <div className="text-[10px] text-emerald-300/85">🇪🇬 قصة العالم</div>
          <div className="font-display text-2xl text-secondary">أيام الحر الأخيرة</div>
          <div className="mt-1 text-[11px] leading-5 text-secondary/50">{PROJECT_TAGLINE}</div>
        </div>

        <div className="relative mx-3 mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
          {mediaKind === 'audio' ? (
            <div className="flex flex-col items-center gap-3 bg-gradient-to-b from-[#3a2412] to-black px-4 py-8">
              <img
                src={GUIDE_IMG}
                alt="الدليل"
                className="h-40 w-40 rounded-full border-2 border-primary/50 object-cover object-top shadow-lg"
              />
              <div className="text-center text-[12px] text-secondary/70">رامي يروي القصة (صوت)</div>
              <audio
                ref={audioRef}
                src={src}
                className="w-full"
                controls
                playsInline
                preload="auto"
                onEnded={() => setEnded(true)}
              />
            </div>
          ) : (
            <video
              ref={videoRef}
              src={src}
              className="bg-black object-contain"
              style={{
                width: portrait ? 'min(100%, 27vh)' : '100%',
                maxHeight: '50vh',
                aspectRatio: portrait ? '9 / 16' : '16 / 9',
              }}
              playsInline
              controls
              preload="auto"
              onEnded={() => setEnded(true)}
              onError={() => {
                /* don't force-end on first glitch — try audio fallback */
                setMediaKind('audio')
                setSrc('/heat/story.wav')
              }}
            />
          )}
          <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-2 rounded-full bg-black/55 px-2 py-1">
            <img src={GUIDE_IMG} alt="" className="h-8 w-8 rounded-full object-cover object-top" />
            <span className="text-[10px] text-secondary/90">رامي — دليل الكثبان</span>
          </div>
        </div>

        <div className="space-y-2 p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
          <p className="text-center text-[12px] leading-6 text-secondary/65">
            شاهد/اسمع القصة ثم ادخل <strong className="text-secondary/85">الدليل التفاعلي</strong> مع نفس المستكشف.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPhase('guide')}
              className="flex-1 rounded-xl border border-white/15 py-3 text-[12px] text-secondary/55 active:scale-[0.98]"
            >
              تخطي للـ دليل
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
