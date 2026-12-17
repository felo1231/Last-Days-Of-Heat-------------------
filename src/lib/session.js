const KEY = 'scorchquest.session'

export function readSession() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    if (!s || typeof s !== 'object') return null
    if (!s.mode) return null
    return s
  } catch {
    return null
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    /* private mode */
  }
  try {
    if (session?.name) localStorage.setItem('scorchquest.name', String(session.name).slice(0, 18))
  } catch {
    /* ignore */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function continueAsGuest(name) {
  const session = {
    mode: 'guest',
    name: (name || 'Guest').trim().slice(0, 18) || 'Guest',
    at: Date.now(),
  }
  saveSession(session)
  return session
}

export function continueWithGoogle(profile) {
  const session = {
    mode: 'google',
    name: (profile?.name || profile?.email || 'Survivor').trim().slice(0, 18),
    email: profile?.email || '',
    picture: profile?.picture || '',
    sub: profile?.sub || '',
    at: Date.now(),
  }
  saveSession(session)
  return session
}
