const SRCS = {
  pickup: '/heat/audio/pickup.mp3',
  craft: '/heat/audio/craft.mp3',
  alert: '/heat/audio/alert.mp3',
}

let muted = false
const cache = {}

export function setSfxMuted(v) {
  muted = !!v
}

export function sfx(name, volume = 0.5) {
  if (muted) return
  const src = SRCS[name]
  if (!src || typeof Audio === 'undefined') return
  try {
    let a = cache[name]
    if (!a) {
      a = new Audio(src)
      a.preload = 'auto'
      cache[name] = a
    }
    a.volume = volume
    a.currentTime = 0
    const p = a.play()
    if (p && p.catch) p.catch(() => {})
  } catch {
    /* never break the run for audio */
  }
}
