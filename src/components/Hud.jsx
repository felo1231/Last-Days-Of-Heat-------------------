import MiniMap from './MiniMap'
import { WEATHER } from '../game/data/config'

const TONE = {
  info: 'border-secondary/30 text-secondary',
  good: 'border-emerald-400/50 text-emerald-200',
  bad: 'border-red-400/60 text-red-200',
}

export function Bar({ value, max = 100, color, height = 'h-1.5' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`w-full ${height} rounded-full bg-black/45 overflow-hidden`}>
      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

function Stat({ icon, label, value, sub, color, danger }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-1">
        <span className="text-[13px] leading-none">{icon}</span>
        <span className={`font-display text-lg leading-none ${danger ? 'text-red-300' : 'text-secondary'}`}>{value}</span>
        {sub && <span className="text-[9px] uppercase tracking-wider text-secondary/45">{sub}</span>}
      </div>
      <div className="mt-1">
        <Bar value={value} max={100} color={color} />
      </div>
      <div className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-secondary/40">{label}</div>
    </div>
  )
}

export default function Hud({ hud, onCraft, onBoard, onMap, muted, onToggleMute, onMenu }) {
  if (!hud) return null
  const tempPct = Math.max(0, Math.min(100, ((hud.temp - 34) / 12) * 100))
  const tempColor = hud.temp > 41 ? '#ff5340' : hud.temp > 39.6 ? '#ff9b3d' : '#ffd479'
  const clock = `${String(Math.floor(hud.minutes / 60)).padStart(2, '0')}:${String(hud.minutes % 60).padStart(2, '0')}`
  const w = WEATHER[hud.weather] || WEATHER.clear
  const weatherColor =
    hud.weather === 'sandstorm'
      ? 'text-amber-200'
      : hud.weather === 'heatwave'
        ? 'text-red-300'
        : hud.weather === 'dryspell'
          ? 'text-orange-300'
          : 'text-secondary/60'

  const obj = hud.objective
  const effects = hud.effects || []
  const dLvl = hud.dangerLevel || 0

  return (
    <>
      {/* Exit to main menu */}
      <button
        type="button"
        onClick={onMenu}
        aria-label="القائمة الرئيسية"
        className="fixed z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/55 text-lg text-secondary/90 shadow-lg backdrop-blur-sm active:scale-95"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.55rem)', left: '0.55rem' }}
      >
        ✕
      </button>

      {dLvl > 0.22 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background: 'radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 42%, rgba(214,34,16,0.75) 100%)',
            opacity: 0.25 + dLvl * 0.6,
          }}
        />
      )}

      {/* top status strip */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto w-full max-w-3xl px-3 pt-2">
          <div className={`scorch-chip rounded-2xl px-3 py-2 rise-in ${hud.danger ? 'ring-1 ring-red-500/70' : ''}`}>
            <div className="grid grid-cols-4 gap-2.5">
              <Stat
                icon="💧"
                label="Hydration"
                value={hud.water}
                sub={`/${hud.maxWater}`}
                color="linear-gradient(90deg,#2b9ec4,#63d8f0)"
                danger={hud.water < 16}
              />
              <div className="min-w-0">
                <div className="flex items-baseline gap-1">
                  <span className="text-[13px] leading-none">🌡️</span>
                  <span className={`font-display text-lg leading-none ${hud.temp > 40.5 ? 'text-red-300' : 'text-secondary'}`}>
                    {hud.temp.toFixed(1)}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-secondary/45">°C</span>
                </div>
                <div className="mt-1">
                  <Bar value={tempPct} max={100} color={tempColor} />
                </div>
                <div className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-secondary/40">Core temp</div>
              </div>
              <Stat icon="❤️" label="Health" value={hud.hp} color="linear-gradient(90deg,#c2382a,#ff7b5e)" danger={hud.hp < 34} />
              <Stat icon="⚡" label="Energy" value={hud.energy} color="linear-gradient(90deg,#c99b2e,#ffd479)" danger={hud.energy < 15} />
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-[9px] uppercase tracking-[0.14em]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-semibold text-secondary/70">يوم {hud.day}</span>
                <span className="text-secondary/35">·</span>
                <span className="text-secondary/60">{clock}</span>
                <span className={`truncate ${weatherColor}`}>
                  {w.icon} {w.label}
                  {hud.weather !== 'clear' && hud.weatherLeft ? ` ${hud.weatherLeft}s` : ''}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span style={{ color: hud.rank?.color || '#ffb15c' }}>{hud.rank?.name || 'Greenhorn'}</span>
                <span className="font-semibold text-primary">{hud.score}</span>
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="scorch-chip rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-[0.18em] text-secondary/60">
              {hud.zone}
            </span>
            {effects.map((e) => (
              <span
                key={e.label}
                className={`scorch-chip rounded-full px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] ${
                  e.tone === 'bad' ? 'text-red-200' : 'text-emerald-200'
                }`}
              >
                {e.label}
              </span>
            ))}
          </div>

          {obj && (
            <div className="mt-1.5 scorch-chip rounded-xl px-2.5 py-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[13px] leading-none">{obj.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[10.5px] uppercase tracking-[0.1em] text-secondary/90">{obj.label}</span>
                    <span className="font-display text-[12px] shrink-0 text-primary">
                      {obj.progress}/{obj.target}
                    </span>
                  </div>
                  <div className="mt-1">
                    <Bar value={obj.progress} max={obj.target} color="linear-gradient(90deg,#8ff0d8,#ffd479)" height="h-1" />
                  </div>
                  <div className="mt-0.5 truncate text-[8.5px] uppercase tracking-[0.12em] text-secondary/35">{obj.hint}</div>
                </div>
                <span className="shrink-0 font-display text-[10px] text-secondary/35">
                  {hud.objDone}/{hud.objTotal}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* minimap */}
      <button
        onClick={onMap}
        aria-label="Open map"
        className="fixed right-2.5 z-20 h-[84px] w-[84px] overflow-hidden rounded-full border-2 border-primary/40 shadow-lg active:scale-95 transition"
        style={{ bottom: 'calc(env(safe-area-inset-bottom,0px) + 5.6rem)' }}
      >
        <MiniMap hud={hud} />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 py-[1px] text-center text-[7px] uppercase tracking-[0.16em] text-secondary/80">
          map
        </span>
      </button>

      {/* inventory + actions */}
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)]">
        <div className="mx-auto flex w-full max-w-3xl items-end justify-between gap-2 px-3">
          <div className="scorch-chip flex max-w-[58%] flex-wrap gap-x-2.5 gap-y-1 rounded-2xl px-2.5 py-2">
            {[
              ['water', '💧'],
              ['wood', '🪵'],
              ['metal', '🔩'],
              ['fabric', '🧵'],
              ['food', '🍖'],
              ['tech', '⚙️'],
            ].map(([k, icon]) => (
              <span key={k} className="flex items-center gap-0.5 text-[11px] text-secondary/85">
                <span className="text-[12px]">{icon}</span>
                <span className="font-display text-sm leading-none">{hud.inv[k] || 0}</span>
              </span>
            ))}
            {hud.broken && (
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-red-300">
                🔧 {hud.broken}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="scorch-chip h-11 w-11 rounded-full text-base transition active:scale-95"
              aria-label="Toggle sound"
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <button
              onClick={onBoard}
              className="scorch-chip h-11 w-11 rounded-full text-base transition active:scale-95"
              aria-label="Leaderboard"
            >
              🏆
            </button>
            <button
              onClick={onCraft}
              className="h-14 rounded-2xl px-5 font-display text-xl tracking-wider text-black shadow-lg transition active:scale-95"
              style={{ background: 'linear-gradient(160deg,#ffb15c,#ff7a1a)' }}
            >
              صنع
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export function Notice({ notice }) {
  if (!notice) return null
  return (
    <div
      className="pointer-events-none fixed left-0 right-0 z-30 flex justify-center px-3"
      style={{ top: 'calc(env(safe-area-inset-top,0px) + 196px)' }}
    >
      <div
        className={`toast-in scorch-chip max-w-[92%] rounded-full px-4 py-1.5 text-center text-[11px] uppercase tracking-[0.12em] ${
          TONE[notice.tone] || TONE.info
        }`}
      >
        {notice.text}
      </div>
    </div>
  )
}
