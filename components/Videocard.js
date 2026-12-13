'use client'
import { useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, Clock, Flame, Crown, Lock } from 'lucide-react'

const fmtViews = (n) => {
  if (!n) return '0'
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}

const fmtDuration = (s) => {
  if (!s) return ''
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

const isNew = (dateStr) => {
  if (!dateStr) return false
  return (Date.now() - new Date(dateStr)) < 1000 * 60 * 60 * 24 * 3
}

// Score color: green at 90+, yellow at 70+, red below
const scoreColor = (score) => {
  if (!score) return '#888'
  if (score >= 90) return '#1baf7a'
  if (score >= 75) return '#f5c518'
  return '#ff6b35'
}

const scoreLabel = (score) => {
  if (!score) return null
  if (score >= 95) return 'Legendary'
  if (score >= 90) return 'Elite'
  if (score >= 80) return 'Top Tier'
  if (score >= 70) return 'Curated'
  return 'Selected'
}

function useScrollReveal(ref) {
  const [visible, setVisible] = useState(false)
  const { useEffect } = require('react')
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect() }
    }, { threshold: 0.08 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [ref])
  return visible
}

export default function VideoCard({ video, index }) {
  const router = useRouter()
  const cardRef = useRef(null)
  const wrapRef = useRef(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [hovered, setHovered] = useState(false)
  const [glow, setGlow] = useState({ x: 50, y: 50 })
  const [pulse, setPulse] = useState(false)
  const [liveViewers] = useState(() => Math.floor(Math.random() * 80) + 12)
  const visible = useScrollReveal(wrapRef)

  const onMove = useCallback((e) => {
    const c = cardRef.current; if (!c) return
    const r = c.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    setTilt({ x: ((y - r.height / 2) / r.height) * 12, y: ((x - r.width / 2) / r.width) * -12 })
    setGlow({ x: (x / r.width) * 100, y: (y / r.height) * 100 })
  }, [])

  const onEnter = useCallback(() => {
    setHovered(true); setPulse(true)
    setTimeout(() => setPulse(false), 650)
  }, [])

  const onLeave = useCallback(() => {
    setTilt({ x: 0, y: 0 }); setHovered(false)
  }, [])

  const handleClick = () => {
    if (video.is_premium_only) { router.push('/premium'); return }
    router.push(`/video/${video.id}`)
  }

  const topHeight = Array.isArray(video.renditions) ? Math.max(0, ...video.renditions.map(r => (r && r.h) || 0)) : 0
  const thumbnail = video.thumbnail_url || `https://picsum.photos/seed/${video.id}/400/225`
  const score = video.curation_score
  const note = video.curation_note
  const color = scoreColor(score)

  return (
    <div ref={wrapRef} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(28px)',
      transition: `opacity 0.5s ease ${(index % 5) * 0.065}s, transform 0.5s ease ${(index % 5) * 0.065}s`,
    }}>
      <div
        ref={cardRef}
        onClick={handleClick}
        onMouseMove={onMove}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        style={{
          borderRadius: '10px', overflow: 'hidden',
          background: 'var(--surface)', cursor: 'pointer', position: 'relative',
          transform: hovered
            ? `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(-8px) scale(1.03)`
            : 'perspective(900px) rotateX(0) rotateY(0) translateY(0) scale(1)',
          transition: hovered ? 'transform 0.07s ease' : 'transform 0.55s cubic-bezier(0.23,1,0.32,1)',
          boxShadow: hovered
            ? `0 22px 55px rgba(255,61,61,0.22), 0 0 0 1px rgba(255,61,61,0.2)`
            : score >= 90
              ? `0 2px 12px rgba(0,0,0,0.6), 0 0 0 1px ${color}33`
              : '0 2px 12px rgba(0,0,0,0.6)',
        }}
      >
        {pulse && <div style={{ position: 'absolute', inset: '-2px', borderRadius: '12px', border: '2px solid rgba(255,61,61,0.55)', animation: 'pulseRing 0.65s ease-out forwards', pointerEvents: 'none', zIndex: 20 }} />}

        {/* Glow overlay */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none', borderRadius: '10px', opacity: hovered ? 1 : 0, transition: 'opacity 0.2s ease', background: `radial-gradient(circle at ${glow.x}% ${glow.y}%, rgba(255,80,80,0.14) 0%, transparent 62%)` }} />
        <div style={{ position: 'absolute', inset: 0, zIndex: 11, pointerEvents: 'none', borderRadius: '10px', background: hovered ? `linear-gradient(${128 + tilt.y * 4}deg, rgba(255,255,255,0.07) 0%, transparent 45%)` : 'none' }} />

        {/* Thumbnail */}
        <div style={{ position: 'relative', paddingBottom: '56.25%', overflow: 'hidden' }}>
          <img
            src={thumbnail}
            alt={video.title}
            loading="lazy"
            decoding="async"
            style={{
              position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
              transform: hovered ? 'scale(1.08)' : 'scale(1)',
              transition: 'transform 0.55s cubic-bezier(0.23,1,0.32,1)',
              filter: hovered ? 'brightness(0.75)' : 'brightness(1)',
            }}
          />
          {/* Short silent preview that plays while hovering, like the big players */}
          {hovered && video.preview_url && (
            <video
              src={video.preview_url}
              muted loop playsInline autoPlay preload="none" aria-hidden="true"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0.15) 50%,transparent 100%)' }} />

          {/* Curation note on hover: the golden differentiator */}
          {note && hovered && (
            <div style={{
              position: 'absolute', inset: 0, zIndex: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '0.75rem',
            }}>
              <div style={{
                background: 'rgba(0,0,0,0.88)',
                backdropFilter: 'blur(8px)',
                border: `1px solid ${color}44`,
                borderRadius: '10px',
                padding: '0.6rem 0.75rem',
                textAlign: 'center',
              }}>
                <p style={{
                  fontSize: '10px', fontWeight: 700,
                  color: color, textTransform: 'uppercase',
                  letterSpacing: '0.08em', marginBottom: '4px',
                }}>
                  Why this made the cut
                </p>
                <p style={{
                  fontSize: '11px', color: '#fff',
                  lineHeight: 1.5, fontStyle: 'italic',
                }}>
                  "{note}"
                </p>
              </div>
            </div>
          )}

          {/* Play button: hidden when note is showing */}
          {!note && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: hovered ? 1 : 0, transition: 'opacity 0.22s ease', zIndex: 14 }}>
              {video.is_premium_only ? (
                <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(245,197,24,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 10px rgba(245,197,24,0.15)' }}>
                  <Lock size={16} color="#000" />
                </div>
              ) : (
                <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(255,61,61,0.95)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 10px rgba(255,61,61,0.12), 0 0 40px rgba(255,61,61,0.55)' }}>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="white"><path d="M4 2l10 6-10 6V2z" /></svg>
                </div>
              )}
            </div>
          )}

          {/* Duration */}
          {video.duration_seconds && (
            <span style={{ position: 'absolute', bottom: '7px', right: '7px', background: 'rgba(0,0,0,0.92)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '3px', zIndex: 16 }}>
              <Clock size={8} />{fmtDuration(video.duration_seconds)}
            </span>
          )}

          {/* Live viewers */}
          {hovered && !video.is_premium_only && (
            <span style={{ position: 'absolute', bottom: '7px', left: '7px', background: 'rgba(0,0,0,0.85)', color: '#1baf7a', fontSize: '9px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '3px', zIndex: 16 }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#1baf7a', display: 'inline-block', animation: 'livePulse 1.2s ease-in-out infinite' }} />
              {liveViewers} watching
            </span>
          )}

          {/* Top badges */}
          {isNew(video.created_at) && (
            <span style={{ position: 'absolute', top: '7px', left: '7px', background: 'linear-gradient(135deg,#1baf7a,#0d7a55)', color: 'white', fontSize: '9px', fontWeight: 800, padding: '2px 8px', borderRadius: '20px', textTransform: 'uppercase', letterSpacing: '0.05em', zIndex: 16 }}>
              New
            </span>
          )}
          {video.is_admin_curated && !isNew(video.created_at) && (
            <span style={{ position: 'absolute', top: '7px', left: '7px', background: 'linear-gradient(135deg,#ff3d3d,#ff6000)', color: 'white', fontSize: '9px', fontWeight: 800, padding: '2px 8px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '3px', textTransform: 'uppercase', letterSpacing: '0.05em', zIndex: 16 }}>
              <Flame size={8} />Staff Pick
            </span>
          )}
          {topHeight >= 720 && (
            <span style={{ position: 'absolute', top: video.is_premium_only ? '27px' : '7px', right: '7px', background: 'rgba(0,0,0,0.78)', color: '#fff', fontSize: '9px', fontWeight: 800, padding: '2px 5px', borderRadius: '4px', letterSpacing: '0.04em', border: '1px solid rgba(255,255,255,0.25)' }}>
              {topHeight >= 2160 ? '4K' : topHeight >= 1080 ? 'FHD' : 'HD'}
            </span>
          )}
          {video.is_premium_only && (
            <span style={{ position: 'absolute', top: '7px', right: '7px', background: 'linear-gradient(135deg,#f5c518,#b8860b)', color: '#000', fontSize: '9px', fontWeight: 800, padding: '2px 8px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '3px', textTransform: 'uppercase', letterSpacing: '0.05em', zIndex: 16 }}>
              <Crown size={8} />VIP
            </span>
          )}
        </div>

        {/* Card info */}
        <div style={{ padding: '10px 12px 13px' }}>
          <h3 style={{
            color: hovered ? '#fff' : 'var(--text)', fontSize: '12px', fontWeight: 600,
            lineHeight: 1.45, marginBottom: '7px',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
            transition: 'color 0.2s ease',
          }}>
            {video.title}
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: 'var(--text2)' }}>
              <Eye size={10} />{fmtViews(video.view_count)}
            </span>

            {/* Curation score badge */}
            {score ? (
              <span style={{
                display: 'flex', alignItems: 'center', gap: '3px',
                fontSize: '10px', fontWeight: 800,
                color: color,
                padding: '2px 6px', borderRadius: '6px',
                background: `${color}15`,
                border: `1px solid ${color}30`,
              }}>
                {score}/100
                {scoreLabel(score) && (
                  <span style={{ fontSize: '9px', opacity: 0.8 }}>
                    {scoreLabel(score)}
                  </span>
                )}
              </span>
            ) : (
              video.categories && (
                <span style={{ fontSize: '10px', color: 'var(--accent)', fontWeight: 700, opacity: 0.8 }}>
                  {video.categories.name}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
