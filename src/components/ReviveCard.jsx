import { useEffect, useState } from 'react'
import { auth } from '../lib/auth'
import { payments } from '../lib/payments'
import { ads } from '../lib/ads'

const SKU = 'phoenix-pass'
const PRICE = 1.99

/**
 * Second Wind / revive offer shown on the death screen.
 *  - one free revive per run (everyone)
 *  - a bought Phoenix Pass = a revive every time, forever
 *  - a rewarded ad = one revive (store build only)
 */
export default function ReviveCard({ revivesUsed, onRevive, onPassChange }) {
  const [pass, setPass] = useState(false)
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [adOn, setAdOn] = useState(false)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    const check = () => {
      payments
        .hasPurchased(SKU)
        .then((v) => {
          if (!alive) return
          setPass(!!v)
          onPassChange?.(!!v)
        })
        .catch(() => {})
    }
    check()
    let offPay = null
    try {
      offPay = payments.onPayment(() => check())
    } catch {
      offPay = null
    }
    const offAuth = auth.onAuthChange((u) => {
      setUser(u)
      check()
    })
    ads
      .status()
      .then((s) => {
        if (alive) setAdOn(!!s?.available)
      })
      .catch(() => {})
    return () => {
      alive = false
      try {
        offPay?.unsubscribe?.()
      } catch {
        /* live poke only */
      }
      try {
        offAuth?.()
      } catch {
        /* noop */
      }
    }
  }, [])

  const freeLeft = revivesUsed < 1
  const canRevive = pass || freeLeft

  const doRevive = () => {
    setMsg('')
    onRevive?.()
  }

  const buy = async () => {
    setMsg('')
    if (!auth.isAuthenticated()) {
      await auth.signIn()
      return
    }
    setBusy('buy')
    try {
      await payments.checkout({ sku: SKU, name: 'Phoenix Pass', amount: PRICE, currency: 'USD' })
    } catch (e) {
      const code = e?.code
      if (code === 'NO_CONNECTION') setMsg('Payments are not connected yet. The app owner still has to finish the setup.')
      else if (code === 'UNSUPPORTED') setMsg('This payment method cannot take this purchase. Try again later.')
      else setMsg('The payment could not be started. Try again.')
    } finally {
      setBusy('')
    }
  }

  const watchAd = async () => {
    setMsg('')
    setBusy('ad')
    try {
      const reward = await ads.rewarded('revive')
      if (reward) doRevive()
      else setMsg('No revive — the ad was closed early.')
    } catch {
      setMsg('The ad could not be shown right now.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="mb-3 rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/15 to-transparent p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-display text-[15px] tracking-wide text-primary">
            {pass ? 'PHOENIX PASS' : freeLeft ? 'SECOND WIND' : 'OUT OF SECOND WINDS'}
          </div>
          <div className="mt-0.5 text-[10px] leading-snug text-secondary/55">
            {pass
              ? 'Your pass brings you back every time. Unlimited revives.'
              : freeLeft
                ? 'One free revive each run. Back on your feet with water and a cooler core.'
                : 'Your free revive is spent this run. Buy the pass for a revive every time, or watch a short ad.'}
          </div>
        </div>
        <span className="text-2xl">{pass ? '🔥' : freeLeft ? '✨' : '🔒'}</span>
      </div>

      {canRevive ? (
        <button
          onClick={doRevive}
          className="mt-2.5 w-full rounded-xl py-3 font-display text-base tracking-wider text-black active:scale-[0.98]"
          style={{ background: 'linear-gradient(160deg,#ffd08a,#ff8a2a)' }}
        >
          RISE AGAIN
        </button>
      ) : (
        <div className="mt-2.5 space-y-2">
          <button
            onClick={buy}
            disabled={busy === 'buy'}
            className="w-full rounded-xl py-3 font-display text-base tracking-wider text-black active:scale-[0.98] disabled:opacity-60"
            style={{ background: 'linear-gradient(160deg,#ffd08a,#ff8a2a)' }}
          >
            {busy === 'buy' ? 'OPENING…' : `PHOENIX PASS · $${PRICE.toFixed(2)}`}
          </button>
          <div className="text-center text-[9px] uppercase tracking-[0.14em] text-secondary/35">
            Revive every run, on every device{user ? '' : ' · sign in first'}
          </div>
          {adOn && (
            <button
              onClick={watchAd}
              disabled={busy === 'ad'}
              className="w-full rounded-xl border border-white/20 py-2.5 font-display text-[13px] tracking-wider text-secondary/85 active:scale-[0.98] disabled:opacity-60"
            >
              {busy === 'ad' ? 'LOADING AD…' : '🎬 WATCH AN AD — FREE REVIVE'}
            </button>
          )}
        </div>
      )}

      {msg && <div className="mt-2 text-center text-[10.5px] leading-snug text-red-300/90">{msg}</div>}
      {!user && (
        <button
          onClick={() => auth.signIn()}
          className="mt-2 w-full text-center text-[10px] uppercase tracking-[0.16em] text-primary/70 underline decoration-primary/30 underline-offset-2"
        >
          Sign in so your pass follows you
        </button>
      )}
    </div>
  )
}
