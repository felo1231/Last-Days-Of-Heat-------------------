import { useEffect, useState } from 'react'
import { auth } from '../lib/auth'

export default function AccountChip({ className = '', style }) {
  const [user, setUser] = useState(() => auth.getCurrentUser())

  useEffect(() => auth.onAuthChange((u) => setUser(u)), [])

  const label = user ? (user.displayName || user.email || 'Account').split('@')[0] : 'Sign in'

  return (
    <button
      onClick={() => {
        auth.signIn()
      }}
      className={`scorch-chip flex items-center gap-1.5 rounded-full px-3 py-2 text-[10px] uppercase tracking-[0.16em] active:scale-95 ${className}`}
      style={style}
    >
      <span className="text-xs leading-none">{user ? '👤' : '🔑'}</span>
      <span className="max-w-[7.5rem] truncate">{label}</span>
    </button>
  )
}
