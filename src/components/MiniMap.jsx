import { ZONES } from '../game/data/config'

const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`

// Shared world map renderer — the small corner minimap and the full panel.
export default function MiniMap({ hud, detailed = false }) {
  if (!hud) return null
  const w = hud.world?.w || 3600
  const h = hud.world?.h || 3600
  const seen = new Set(hud.zonesSeen || [])
  const dot = detailed ? 62 : 105
  const ring = detailed ? 22 : 34

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width={w} height={h} fill="#1b1108" />
      {/* wind-scoured bands, purely atmospheric */}
      <rect x="0" y={h * 0.32} width={w} height={h * 0.05} fill="#2a1a0c" opacity="0.5" />
      <rect x="0" y={h * 0.68} width={w} height={h * 0.04} fill="#2a1a0c" opacity="0.4" />

      {ZONES.filter((z) => z.r > 0).map((z) => {
        const found = seen.has(z.id) || detailed
        return (
          <g key={z.id} opacity={found ? 1 : 0.22}>
            <circle cx={z.x} cy={z.y} r={z.r} fill={hex(z.tint)} opacity="0.45" />
            <circle
              cx={z.x}
              cy={z.y}
              r={z.r}
              fill="none"
              stroke={hex(z.tint)}
              strokeWidth={detailed ? 12 : 22}
              opacity="0.85"
            />
            {detailed && (
              <text
                x={z.x}
                y={z.y + 26}
                textAnchor="middle"
                fontSize="88"
                fontFamily="Bebas Neue, sans-serif"
                fill="#fff4e2"
                opacity="0.9"
              >
                {z.name}
              </text>
            )}
          </g>
        )
      })}

      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        fill="none"
        stroke="#7a5636"
        strokeWidth={detailed ? 22 : 40}
      />

      {hud.shelter?.tier > 0 && (
        <circle
          cx={hud.shelter.x}
          cy={hud.shelter.y}
          r={detailed ? 90 : 130}
          fill="#ffb066"
          opacity="0.3"
          stroke="#ffd9a0"
          strokeWidth={detailed ? 10 : 16}
        />
      )}

      {(hud.drops || []).map((d, i) => (
        <rect
          key={i}
          x={d.x - (detailed ? 46 : 70)}
          y={d.y - (detailed ? 46 : 70)}
          width={detailed ? 92 : 140}
          height={detailed ? 92 : 140}
          fill="#8ff0d8"
          stroke="#0b2b26"
          strokeWidth={detailed ? 8 : 14}
        />
      ))}

      <circle cx={hud.px} cy={hud.py} r={dot} fill="#ffffff" stroke="#ff7a1a" strokeWidth={ring} />
    </svg>
  )
}
