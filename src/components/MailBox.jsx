import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { listMail, markAllRead, markRead, unreadCount } from '../lib/mail'

export default function MailBox({ onClose }) {
  const [tick, setTick] = useState(0)
  const mails = useMemo(() => listMail(), [tick])
  const [openId, setOpenId] = useState(null)
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null
  if (!host) return null

  const selected = mails.find((m) => m.id === openId) || null
  const unread = unreadCount()

  const open = (id) => {
    markRead(id)
    setOpenId(id)
    setTick((n) => n + 1)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      dir="rtl"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full overflow-y-auto rounded-t-3xl scorch-panel p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] rise-in md:max-w-lg md:rounded-3xl md:pb-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-2xl tracking-wider text-secondary">📬 صندوق البريد</div>
            <div className="text-[10px] tracking-[0.12em] text-secondary/45">
              أخبار اللعبة · القصة · التحديثات
              {unread > 0 ? ` · ${unread} غير مقروء` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button
                onClick={() => {
                  markAllRead()
                  setTick((n) => n + 1)
                }}
                className="rounded-full border border-white/15 px-2.5 py-1.5 text-[10px] text-secondary/60"
              >
                قراءة الكل
              </button>
            )}
            <button onClick={onClose} className="h-10 w-10 rounded-full border border-white/15 text-secondary/70 active:scale-95">
              ✕
            </button>
          </div>
        </div>

        {selected ? (
          <div className="rounded-2xl border border-primary/25 bg-black/35 p-4">
            <button onClick={() => setOpenId(null)} className="mb-2 text-[11px] text-primary/80">
              ← رجوع للقائمة
            </button>
            <div className="flex items-start gap-2">
              <span className="text-2xl">{selected.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-xl text-secondary">{selected.title}</div>
                <div className="mt-0.5 text-[10px] text-secondary/45">
                  من: {selected.from} · {selected.date}
                  {selected.tag ? ` · ${selected.tag}` : ''}
                </div>
              </div>
            </div>
            <div className="mt-3 whitespace-pre-wrap text-[13px] leading-7 text-secondary/80">{selected.body}</div>
          </div>
        ) : (
          <div className="space-y-1.5">
            {mails.map((m) => (
              <button
                key={m.id}
                onClick={() => open(m.id)}
                className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-right active:scale-[0.99] ${
                  m.unread
                    ? 'border-primary/40 bg-primary/10'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <span className="mt-0.5 text-xl">{m.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-display text-[15px] text-secondary">{m.title}</span>
                    {m.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-secondary/50">
                    {m.from} · {m.date} · {m.tag}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    host,
  )
}
