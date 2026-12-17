/** Local sprite sheets under public/heat/sprites */
export function gameAsset(key) {
  if (!key || typeof key !== 'string') {
    console.warn('[gameAsset] empty or non-string key')
    return ''
  }
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)
  return `/heat/sprites/${safe}.png`
}
