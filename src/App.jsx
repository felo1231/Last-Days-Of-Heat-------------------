import { useCallback, useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import createBootScene from './lib/game/BootScene'
import { EventBus } from './lib/game'
import manifest from './game/assets.manifest'
import MenuScene from './game/scenes/MenuScene'
import PlayScene from './game/scenes/PlayScene'
import RaceScene from './game/scenes/RaceScene'
import TowerScene from './game/scenes/TowerScene'
import Hud, { Notice } from './components/Hud'
import CraftPanel from './components/CraftPanel'
import Leaderboard from './components/Leaderboard'
import DeathPanel from './components/DeathPanel'
import MapPanel from './components/MapPanel'
import NotesPanel from './components/NotesPanel'
import AuthGate from './components/AuthGate'
import EventsHub from './components/EventsHub'
import StoryIntro from './components/StoryIntro'
import MailBox from './components/MailBox'
import EcoTip from './components/EcoTip'
import MissionPanel from './components/MissionPanel'
import { storySeen, unreadCount } from './lib/mail'
import { nextTip, PROJECT_TAGLINE } from './game/data/climate'
import { readCaches } from './lib/ledger'
import { clearSession, readSession } from './lib/session'
import { setSfxMuted } from './game/systems/audio'
import { eco, ecoOnChange } from './lib/economy'
import { readLastHero } from './game/data/roster'
import { readName, saveName, saveRun } from './lib/ledger'

const BootScene = createBootScene(manifest, { startKey: 'menu' })

const MENU_BG = '/heat/menu.webp?v=egypt-nile-2'
const MUSIC = '/heat/audio/music.mp3'

const GAME_CONFIG = {
  scene: [BootScene, MenuScene, PlayScene, RaceScene, TowerScene],
  transparent: true,
  backgroundColor: 'rgba(0,0,0,0)',
}

export default function App() {
  const [session, setSession] = useState(() => readSession())
  const [mode, setMode] = useState('menu')
  const [hud, setHud] = useState(null)
  const [notice, setNotice] = useState(null)
  const [panel, setPanel] = useState(null)
  const [final, setFinal] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [muted, setMuted] = useState(false)
  const [revivesUsed, setRevivesUsed] = useState(0)
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [showStory, setShowStory] = useState(() => !storySeen(readSession()))
  const [forceStory, setForceStory] = useState(false) // إعادة فتح الفيديو/الدليل من القائمة
  const [ecoTip, setEcoTip] = useState(null)
  const [exitConfirm, setExitConfirm] = useState(false)
  const [runSaved, setRunSaved] = useState(false)
  const ecoCooldown = useRef(0)
  const [mailTick, setMailTick] = useState(0)
  const mailUnread = (() => { void mailTick; return unreadCount() })()
  const playRef = useRef(null)
  const menuRef = useRef(null)
  const audioRef = useRef(null)
  const noticeTimer = useRef(null)
  const feedbackTimer = useRef(null)
  const cachesRef = useRef(readCaches())
  const [, forceEco] = useState(0)

  useEffect(() => ecoOnChange(() => forceEco((n) => n + 1)), [])

  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])

  useEffect(() => {
    const onMode = (m) => {
      setMode(m)
      if (m === 'play') {
        setFinal(null)
        setRunSaved(false)
      }
      if (m !== 'dead') setPanel(null)
    }
    const onHud = (h) => setHud(h)
    const onNotice = (n) => {
      setNotice({ ...n, id: Date.now() })
      clearTimeout(noticeTimer.current)
      noticeTimer.current = setTimeout(() => setNotice(null), 3400)
    }
    const onOver = (f) => setFinal(f)
    EventBus.on('mode', onMode)
    EventBus.on('hud', onHud)
    EventBus.on('notice', onNotice)
    const onEco = (payload) => {
      const now = Date.now()
      if (now - ecoCooldown.current < 28000) return // معلومات بيئية بدون إزعاج مفرط
      const tip = nextTip(payload?.tag)
      if (!tip) return
      ecoCooldown.current = now
      setEcoTip(tip)
      playRef.current?.setPaused?.(true)
    }
    EventBus.on('game-over', onOver)
    EventBus.on('eco-tip', onEco)
    return () => {
      EventBus.off('mode', onMode)
      EventBus.off('hud', onHud)
      EventBus.off('notice', onNotice)
      EventBus.off('game-over', onOver)
      EventBus.off('eco-tip', onEco)
      clearTimeout(noticeTimer.current)
      clearTimeout(feedbackTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!session) return
    const a = new Audio(MUSIC)
    a.loop = true
    a.volume = 0.28
    audioRef.current = a
    const kick = () => {
      a.play().catch(() => {})
      window.removeEventListener('pointerdown', kick)
      window.removeEventListener('keydown', kick)
    }
    window.addEventListener('pointerdown', kick)
    window.addEventListener('keydown', kick)
    return () => {
      window.removeEventListener('pointerdown', kick)
      window.removeEventListener('keydown', kick)
      a.pause()
      a.src = ''
    }
  }, [session])

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted
    setSfxMuted(muted)
  }, [muted])

  const onAuthDone = useCallback((s) => {
    setSession(s)
    // New guest / Google account: always re-check story for THIS user
    setShowStory(!storySeen(s))
    setForceStory(false)
  }, [])

  const signOut = () => {
    clearSession()
    setSession(null)
    setPanel(null)
    setMode('menu')
  }

  const openPanel = (name) => {
    setFeedback('')
    setPanel(name)
    playRef.current?.setPaused?.(true)
  }

  const closePanel = () => {
    setPanel(null)
    if (mode !== 'dead') playRef.current?.setPaused?.(false)
  }

  const handleCraft = (id) => {
    const res = playRef.current?.craft?.(id)
    if (!res) return
    setFeedback(res.msg)
    clearTimeout(feedbackTimer.current)
    feedbackTimer.current = setTimeout(() => setFeedback(''), 2800)
  }

  const restart = () => {
    cachesRef.current = readCaches()
    setFinal(null)
    setPanel(null)
    setFeedback('')
    setExitConfirm(false)
    setRunSaved(false)
    setRevivesUsed(0)
    playRef.current?.restartRun?.()
    playRef.current?.setSharedCaches?.(cachesRef.current)
  }

  const saveFinalRun = () => {
    if (!final || runSaved) return
    const name = readName() || 'بلا اسم'
    saveName(name)
    saveRun({
      name,
      score: final.score,
      hero: final.hero,
      day: final.day,
      seconds: final.seconds,
      zones: final.zones,
      gathered: final.gathered || 0,
      resources: final.resourceTotal || 0,
      resourceTotal: final.resourceTotal || 0,
      resGained: final.resGained || {},
      objectives: final.objectives || 0,
    })
    setRunSaved(true)
  }

  const cancelExit = () => {
    setExitConfirm(false)
    if (mode === 'play') playRef.current?.setPaused?.(false)
  }

  const performExit = () => {
    setFinal(null)
    setPanel(null)
    setFeedback('')
    setEcoTip(null)
    setRevivesUsed(0)
    setHud(null)
    setExitConfirm(false)
    // Prefer Phaser API; fallback emit mode if scene already gone
    if (playRef.current?.returnToMenu) {
      playRef.current.returnToMenu()
    } else if (playRef.current?.scene?.start) {
      try {
        playRef.current.scene.start('menu')
      } catch { /* ignore */ }
      setMode('menu')
    } else {
      setMode('menu')
    }
  }

  const confirmExit = () => {
    if (mode === 'play') {
      setExitConfirm(false)
      if (playRef.current?.exitRunAndSave) playRef.current.exitRunAndSave()
      else performExit()
      return
    }
    if (mode === 'dead') saveFinalRun()
    performExit()
  }

  /** Exit run (or death screen) → confirmation → main menu */
  const goToMenu = () => {
    if (exitConfirm) return
    if (mode === 'play') playRef.current?.setPaused?.(true)
    setExitConfirm(true)
  }

  const reviveNow = () => {
    const ok = playRef.current?.revive?.()
    if (!ok) return
    setRevivesUsed((n) => n + 1)
    setFinal(null)
  }

  if (!session) {
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ background: '#140d09' }}>
        <div
          className="fixed inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${MENU_BG})`, backgroundPosition: 'center 30%' }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(20,13,9,0.55) 0%, rgba(20,13,9,0.2) 40%, rgba(20,13,9,0.96) 100%)',
            }}
          />
        </div>
        <AuthGate onDone={onAuthDone} />
      </div>
    )
  }

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: '#140d09' }}>
      {mode === 'menu' && (
        <div
          className="fixed inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${MENU_BG})`, backgroundPosition: 'center 30%' }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(20,13,9,0.5) 0%, rgba(20,13,9,0.1) 38%, rgba(20,13,9,0.97) 100%)',
            }}
          />
        </div>
      )}

      <GameCanvas
        mode="fullscreen"
        config={GAME_CONFIG}
        style={{ backgroundColor: 'transparent' }}
        onSceneReady={(scene) => {
          if (!scene || !scene.scene) return
          if (scene.scene.key === 'play') {
            playRef.current = scene
            scene.setSharedCaches?.(cachesRef.current)
          } else if (scene.scene.key === 'menu') {
            menuRef.current = scene
          }
        }}
      />

      {mode === 'menu' && (
        <>
          <div
            className="tagline-egypt pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2 text-center text-[10px] leading-4 text-secondary/45"
            style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.4rem)' }}
          >
            🇪🇬 {PROJECT_TAGLINE}
          </div>
          <div
            className="scorch-chip fixed left-3 z-20 flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] text-secondary/80"
            style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.7rem)' }}
          >
            <span className="font-display tracking-wider text-primary/90">{session.name}</span>
            <span className="text-secondary/35">·</span>
            <span className="uppercase tracking-[0.12em] text-secondary/45">
              {session.mode === 'google' ? 'جوجل' : 'ضيف'}
            </span>
            {!online && (
              <>
                <span className="text-secondary/35">·</span>
                <span className="uppercase tracking-[0.12em] text-amber-300/80">غير متصل</span>
              </>
            )}
          </div>

          {/* wallet */}
          <div
            className="fixed left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5"
            style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.7rem)' }}
          >
            <span className="scorch-chip rounded-full px-2.5 py-1.5 text-[11px] text-[#FFC94D]">🪙 {eco().coins}</span>
            <span className="scorch-chip rounded-full px-2.5 py-1.5 text-[11px] text-[#8FF0D8]">🎟️ {eco().ep}</span>
            <span className="scorch-chip rounded-full px-2.5 py-1.5 text-[11px] text-[#FFE066]">⭐ ×{eco().starRank}</span>
          </div>

          <div
            className="fixed right-3 z-20 flex flex-col items-end gap-2"
            style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.7rem)' }}
          >
            <button
              onClick={() => setForceStory(true)}
              className="rounded-full px-3 py-2 text-[10px] tracking-[0.06em] text-black active:scale-95"
              style={{ background: 'linear-gradient(160deg,#ffd479,#ff9a3c)' }}
            >
              🎬 القصة والدليل
            </button>
            <button
              onClick={() => setPanel('mission')}
              className="rounded-full px-3 py-2 text-[10px] tracking-[0.06em] text-black active:scale-95"
              style={{ background: 'linear-gradient(160deg,#6ee7b7,#34d399)' }}
            >
              🌍 رسالة المشروع
            </button>
            <button
              onClick={() => setPanel('hub')}
              className="rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-black active:scale-95"
              style={{ background: 'linear-gradient(160deg,#ffd479,#ff7a1a)' }}
            >
              🎪 الأحداث
            </button>
            <button
              onClick={() => setPanel('mail')}
              className="relative scorch-chip rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-primary/90 active:scale-95"
            >
              📬 البريد
              {mailUnread > 0 && (
                <span className="absolute -left-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-black">
                  {mailUnread}
                </span>
              )}
            </button>
            <button
              onClick={() => setEcoTip(nextTip('start'))}
              className="scorch-chip rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-emerald-200/90 active:scale-95"
            >
              🌱 معلومة بيئية
            </button>
            <button
              onClick={() => setPanel('notes')}
              className="scorch-chip rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-primary/90 active:scale-95"
            >
              📓 دليل التوعية
            </button>
            <button
              onClick={() => setPanel('board')}
              className="scorch-chip rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-primary/90 active:scale-95"
            >
              🏆 السجل
            </button>
            <button
              onClick={signOut}
              className="scorch-chip rounded-full px-3 py-2 text-[10px] tracking-[0.08em] text-secondary/55 active:scale-95"
            >
              تبديل لاعب
            </button>
          </div>
        </>
      )}

      {mode === 'play' && hud && (
        <Hud
          hud={hud}
          onCraft={() => openPanel('craft')}
          onBoard={() => openPanel('board')}
          onMap={() => openPanel('map')}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onMenu={goToMenu}
        />
      )}

      <Notice notice={notice} />

      {exitConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center px-4"
          style={{ height: 'var(--visual-height, 100dvh)', background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(6px)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#17100b] p-5 text-center shadow-2xl">
            <div className="mb-2 text-3xl">🏜️</div>
            <div id="exit-confirm-title" className="font-display text-2xl text-secondary">هل أنت متأكد من الخروج؟</div>
            <div className="mt-2 text-[12px] leading-5 text-secondary/60">
              سيتم حفظ نقاط هذه الجولة في السجل، ثم تعود إلى القائمة الرئيسية.
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={cancelExit}
                className="flex-1 rounded-2xl border border-white/15 bg-white/[0.04] py-3 text-[13px] text-secondary active:scale-[0.98]"
              >
                لا، أكمل اللعب
              </button>
              <button
                type="button"
                onClick={confirmExit}
                className="flex-1 rounded-2xl py-3 text-[13px] font-semibold text-[#2a1607] active:scale-[0.98]"
                style={{ background: 'linear-gradient(160deg,#ffd479,#ff9a3c)' }}
              >
                نعم، خروج وحفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {panel === 'craft' && hud && (
        <CraftPanel hud={hud} onCraft={handleCraft} onClose={closePanel} feedback={feedback} />
      )}
      {panel === 'map' && hud && <MapPanel hud={hud} onClose={closePanel} />}
      {panel === 'board' && <Leaderboard onClose={closePanel} />}
      {panel === 'mission' && <MissionPanel onClose={closePanel} />}
      {panel === 'notes' && <NotesPanel onClose={closePanel} />}
      {panel === 'mail' && (
        <MailBox
          onClose={() => {
            closePanel()
            setMailTick((n) => n + 1)
          }}
        />
      )}
      {ecoTip && (
        <EcoTip
          tip={ecoTip}
          onClose={() => {
            setEcoTip(null)
            if (mode === 'play') playRef.current?.setPaused?.(false)
          }}
        />
      )}
      {(showStory || forceStory) && session && (
        <StoryIntro
          session={session}
          onDone={() => {
            setShowStory(false)
            setForceStory((wasForce) => {
              if (!wasForce) setPanel('mission')
              return false
            })
            setMailTick((n) => n + 1)
          }}
        />
      )}
      {panel === 'hub' && (
        <EventsHub
          onClose={closePanel}
          onPlayRace={() => {
            setPanel(null)
            const hero = menuRef.current?.selected ?? readLastHero()
            menuRef.current?.scene.start('race', { hero })
          }}
          onPlayTower={(level) => {
            setPanel(null)
            menuRef.current?.scene.start('tower', { level })
          }}
        />
      )}

      {mode === 'dead' && final && (
        <DeathPanel
          final={final}
          revivesUsed={revivesUsed}
          onRevive={reviveNow}
          onRestart={restart}
          onBoard={() => setPanel('board')}
          onMenu={goToMenu}
          onSubmitted={() => setRunSaved(true)}
        />
      )}
    </div>
  )
}
