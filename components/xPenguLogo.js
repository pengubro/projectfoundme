'use client'
import { useEffect, useRef } from 'react'

// xPenguLogo.js
// The xPengu penguin: googly eyes, red outline, crown on top.
// Usage: <XPenguLogo size="navbar" /> | <XPenguLogo size="hero" /> | <XPenguLogo size="icon" />
// The googly eyes follow the cursor (desktop only, costs almost nothing).
// Each size has its own gradient ids so several can sit on one page.

const RED = '#ff3d3d'
const REST_X = 8.5   // where the pupils sit when nobody is moving the mouse
const REST_Y = 3

function Mark({ k, size, glow = false, follow = false }) {
  const svgRef = useRef(null)
  const eyesRef = useRef(null)

  useEffect(() => {
    if (!follow) return
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let ex = REST_X, ey = REST_Y
    const onMove = (e) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const svg = svgRef.current
        const g = eyesRef.current
        if (!svg || !g) return
        const r = svg.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height * 0.51)
        const dist = Math.hypot(dx, dy) || 1
        const pull = Math.min(dist / 260, 1) * 7.5
        const tx = (dx / dist) * pull
        const ty = (dy / dist) * pull
        // glide a little instead of snapping
        ex += (tx - ex) * 0.5
        ey += (ty - ey) * 0.5
        g.setAttribute('transform', `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf) }
  }, [follow])

  return (
    <svg ref={svgRef} width={(size * 264) / 380} height={size} viewBox="118 14 264 380" fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
      style={glow ? { filter: 'drop-shadow(0 8px 28px rgba(255,61,61,0.45))' } : undefined}>
      <defs>
        <linearGradient id={`body-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#303030" />
          <stop offset="1" stopColor="#101010" />
        </linearGradient>
        <linearGradient id={`belly-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f1f1" />
          <stop offset="1" stopColor="#cbcbcb" />
        </linearGradient>
        <linearGradient id={`crown-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5148" />
          <stop offset="1" stopColor="#d22a10" />
        </linearGradient>
        <linearGradient id={`bar-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a50" />
          <stop offset="1" stopColor="#cf2c14" />
        </linearGradient>
      </defs>

      {/* body + belly */}
      <ellipse cx="248.5" cy="247.5" rx="96" ry="121.5" fill={`url(#body-${k})`} stroke={RED} strokeWidth="3.5" />
      <ellipse cx="248" cy="264" rx="56.5" ry="80" fill={`url(#belly-${k})`} />
      {/* flippers */}
      <path d="M162 216 C140 232 124 268 127 300 C128 314 140 320 148 312 C158 300 162 262 162 216 Z" fill="#262626" stroke={RED} strokeWidth="3" strokeLinejoin="round" />
      <path d="M335 216 C357 232 373 268 370 300 C369 314 357 320 349 312 C339 300 335 262 335 216 Z" fill="#262626" stroke={RED} strokeWidth="3" strokeLinejoin="round" />
      {/* feet */}
      <ellipse cx="222" cy="368" rx="39" ry="14" fill="#ff9500" transform="rotate(-9 222 368)" />
      <ellipse cx="281" cy="368" rx="39" ry="14" fill="#ff9500" transform="rotate(9 281 368)" />
      {/* googly eyes */}
      <circle cx="214" cy="207.5" r="24" fill="#ffffff" />
      <circle cx="280" cy="207.5" r="26.5" fill="#ffffff" />
      <g ref={eyesRef} transform={`translate(${REST_X} ${REST_Y})`}>
        <circle cx="214" cy="207.5" r="16.5" fill="#111111" />
        <circle cx="280" cy="207.5" r="16.5" fill="#111111" />
        <circle cx="221.5" cy="201.5" r="6" fill="#ffffff" />
        <circle cx="287.5" cy="201.5" r="6" fill="#ffffff" />
      </g>
      {/* beak */}
      <path d="M229 231 L267 231 Q267 241 248 256 Q229 241 229 231 Z" fill="#ff9500" stroke="#ff9500" strokeWidth="1.5" strokeLinejoin="round" />
      {/* crown */}
      <g transform="translate(0 9)">
        <path d="M174 80 L183.5 41 L212.5 75 L248 24 L284 75 L312 41 L322 80 Z" fill={`url(#crown-${k})`} strokeLinejoin="round" />
        <rect x="168.5" y="79" width="159" height="20" rx="10" fill={`url(#bar-${k})`} />
      </g>
    </svg>
  )
}

export default function XPenguLogo({ size = 'navbar', className = '' }) {
  if (size === 'icon') {
    return (
      <span className={className} style={{ display: 'inline-flex' }}>
        <Mark k="i" size={34} />
      </span>
    )
  }

  if (size === 'hero') {
    return (
      <div className={className} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.1rem' }}>
        <Mark k="h" size={150} glow follow />
        <div style={{ fontSize: '2.8rem', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
          <span style={{ color: RED }}>x</span>
          <span style={{ color: '#ffffff' }}>Pengu</span>
        </div>
      </div>
    )
  }

  // navbar
  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <Mark k="n" size={42} follow />
      <span style={{ fontSize: '1.3rem', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
        <span style={{ color: RED }}>x</span>
        <span style={{ color: '#ffffff' }}>Pengu</span>
      </span>
    </div>
  )
}
