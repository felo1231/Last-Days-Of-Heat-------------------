/* Last Days of Heat — offline cache */
const CACHE = 'ldoh-v4'
const PRECACHE = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
  '/heat/menu.webp',
  '/heat/guide.jpg',
  '/heat/story.mp4',
  '/heat/audio/music.mp3',
  '/heat/audio/pickup.mp3',
  '/heat/audio/craft.mp3',
  '/heat/audio/alert.mp3',
  '/heat/sprites/dust_devil_spin.png',
  '/heat/sprites/hero1_idle.png',
  '/heat/sprites/hero1_run.png',
  '/heat/sprites/hero2_idle.png',
  '/heat/sprites/hero2_run.png',
  '/heat/sprites/hero3_idle.png',
  '/heat/sprites/hero3_run.png',
  '/heat/sprites/hero4_idle.png',
  '/heat/sprites/hero4_run.png',
  '/heat/sprites/hero5_idle.png',
  '/heat/sprites/hero5_run.png',
  '/heat/sprites/hero6_idle.png',
  '/heat/sprites/hero6_run.png',
  '/heat/sprites/sand_tile.png',
  '/heat/sprites/scorpion_walk.png',
  '/heat/sprites/vulture_fly.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE).catch(() => {})).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, clone)).catch(() => {})
          }
          return res
        })
        .catch(() => cached)
      return cached || network
    }),
  )
})
