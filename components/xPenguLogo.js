'use client'
import { useEffect, useRef } from 'react'

// xPenguLogo.js
// Simple and clear: a classic penguin wearing the crown. The site is king.
// Usage: <XPenguLogo size="navbar" /> | <XPenguLogo size="hero" /> | <XPenguLogo size="icon" />
// The eyes follow the cursor (desktop only, costs almost nothing).
// Each size has its own gradient ids so several can sit on one page.

function Mark({ k, size, glow = false, follow = false }) {
  const svgRef = useRef(null)
  const eyesRef = useRef(null)

  useEffect(() => {
    if (!follow) return
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let ex = 0, ey = 0
    const onMove = (e) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const svg = svgRef.current
        const g = eyesRef.current
        if (!svg || !g) return
        const r = svg.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height * 0.31)
        const dist = Math.hypot(dx, dy) || 1
        const pull = Math.min(dist / 260, 1) * 1.3
        const tx = (dx / dist) * pull
        const ty = (dy / dist) * pull
        // glide a little instead of snapping
        ex += (tx - ex) * 0.5
        ey += (ty - ey) * 0.5
        g.setAttribute('transform', `translate(${(ex - 1.1).toFixed(2)} ${(ey - 0.3).toFixed(2)})`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf) }
  }, [follow])

  return (
    <svg ref={svgRef} width={size} height={size} viewBox="0 0 64 64" fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
      style={glow ? { filter: 'drop-shadow(0 8px 28px rgba(255,61,61,0.45))' } : undefined}>
      <defs>
        <radialGradient id={`bg-${k}`} cx="0.5" cy="0.42" r="0.7">
          <stop offset="0" stopColor="#7a1210" />
          <stop offset="0.6" stopColor="#2a0d0f" />
          <stop offset="1" stopColor="#0d0d0f" />
        </radialGradient>
        <linearGradient id={`body-${k}`} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="58">
          <stop offset="0" stopColor="#34343b" />
          <stop offset="0.5" stopColor="#17171a" />
          <stop offset="1" stopColor="#0e0e10" />
        </linearGradient>
        <linearGradient id={`cr-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf9" />
          <stop offset="1" stopColor="#ddd6ca" />
        </linearGradient>
        <linearGradient id={`bk-${k}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb81f" />
          <stop offset="1" stopColor="#ff7a1a" />
        </linearGradient>
        <linearGradient id={`gd-${k}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="0.55" stopColor="#ffb81f" />
          <stop offset="1" stopColor="#d98a00" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="15" fill={`url(#bg-${k})`} />
      <rect x="0.8" y="0.8" width="62.4" height="62.4" rx="14.3" fill="none" stroke="#ff3d3d" strokeWidth="1.4" />

      <g transform="translate(3.2 4.6) scale(0.9)">
        {/* feet */}
        <ellipse cx="24.5" cy="59" rx="6" ry="2.7" fill={`url(#bk-${k})`} />
        <ellipse cx="39.5" cy="59" rx="6" ry="2.7" fill={`url(#bk-${k})`} />
        {/* flippers */}
        <path d="M13 30 C5.5 36 5 47 9.5 53 C14.5 49 17 41 17 34Z" fill="#1d1d21" stroke="#3a3a42" strokeWidth="0.8" strokeLinejoin="round" />
        <path d="M51 30 C58.5 36 59 47 54.5 53 C49.5 49 47 41 47 34Z" fill="#1d1d21" stroke="#3a3a42" strokeWidth="0.8" strokeLinejoin="round" />
        {/* body */}
        <path d="M32 8 C46 8 53 20 53 35 C53 50 47 58 32 58 C17 58 11 50 11 35 C11 20 18 8 32 8Z" fill={`url(#body-${k})`} />
        {/* belly */}
        <path d="M32 25 C41 25 45.5 33 45.5 42 C45.5 51 40.5 56 32 56 C23.5 56 18.5 51 18.5 42 C18.5 33 23 25 32 25Z" fill={`url(#cr-${k})`} />
        {/* eyes */}
        <circle cx="25" cy="19.5" r="3.6" fill="#fffdf9" />
        <circle cx="39" cy="19.5" r="3.6" fill="#fffdf9" />
        <g ref={eyesRef}>
          <circle cx="26.2" cy="19.8" r="2" fill="#0e0e10" />
          <circle cx="40.2" cy="19.8" r="2" fill="#0e0e10" />
          <circle cx="26.9" cy="19" r="0.7" fill="#ffffff" />
          <circle cx="40.9" cy="19" r="0.7" fill="#ffffff" />
        </g>
        {/* beak */}
        <path d="M28 24 L36 24 Q36 26.5 32 30.5 Q28 26.5 28 24Z" fill={`url(#bk-${k})`} />
        {/* crown */}
        <g transform="translate(32 9.4) rotate(-8) scale(0.66) translate(-32 -9.4)">
          <path d="M22.2 11.6 L20.6 0.8 L27.2 6.6 L32 -1.4 L36.8 6.6 L43.4 0.8 L41.8 11.6 Z"
            fill={`url(#gd-${k})`} stroke="#a86a00" strokeWidth="0.6" strokeLinejoin="round" />
          <rect x="22" y="10" width="20" height="3.4" rx="1" fill="#e49a00" stroke="#a86a00" strokeWidth="0.5" />
          <circle cx="20.6" cy="0.9" r="1.6" fill="#ff3d3d" />
          <circle cx="32" cy="-1.3" r="1.8" fill="#ff3d3d" />
          <circle cx="43.4" cy="0.9" r="1.6" fill="#ff3d3d" />
        </g>
      </g>
    </svg>
  )
}

export default function XPenguLogo({ size = 'navbar', className = '' }) {
  if (size === 'icon') {
    return (
      <span className={className} style={{ display: 'inline-flex' }}>
        <Mark k="i" size={32} />
      </span>
    )
  }

  if (size === 'hero') {
    return (
      <div className={className} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.1rem' }}>
        <Mark k="h" size={120} glow follow />
        <div style={{ fontSize: '2.8rem', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
          <span style={{ color: '#ff3d3d' }}>x</span>
          <span style={{ color: '#ffffff' }}>Pengu</span>
        </div>
      </div>
    )
  }

  // navbar
  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
      <Mark k="n" size={36} follow />
      <span style={{ fontSize: '1.3rem', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
        <span style={{ color: '#ff3d3d' }}>x</span>
        <span style={{ color: '#ffffff' }}>Pengu</span>
      </span>
    </div>
  )
}
