'use client'
import { useRef, useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, Clock } from 'lucide-react'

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

// Score color: green at 90+, yellow at 75+, orange below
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

function useScrollReveal(ref, startVisible = false) {
  const [visible, setVisible] = useState(startVisible)
  useEffect(() => {
    if (startVisible) return undefined
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect() }
    }, { threshold: 0.05 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [ref, startVisible])
  return visible
}

const tag = {
  position: 'absolute', zIndex: 16,
  fontSize: '10px', fontWeight: 800, padding: '3px 6px', borderRadius: '2px',
  letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1,
}

export default function VideoCard({ video, index, progress = 0 }) {
  const router = useRouter()
  const wrapRef = useRef(null)
  const [hovered, setHovered] = useState(false)
  const aboveFold = typeof index === 'number' && index < 6
  const visible = useScrollReveal(wrapRef, aboveFold)

  const onEnter = useCallback(() => setHovered(true), [])
  const onLeave = useCallback(() => setHovered(false), [])

  const handleClick = () => {
    if (video.is_premium_only) { router.push('/premium'); return }
    router.push(`/video/${video.id}`)
  }

  const topHeight = Array.isArray(video.renditions) ? Math.max(0, ...video.renditions.map(r => (r && r.h) || 0)) : 0
  const score = video.curation_score
  const note = video.curation_note
  const color = scoreColor(score)

  return (
    <div ref={wrapRef} style={{
      opacity: visible ? 1 : 0,
      transition: `opacity 0.4s ease ${(index % 5) * 0.05}s`,
    }}>
      <div
        onClick={handleClick}
        role="link"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick() } }}
        onFocus={onEnter}
        onBlur={onLeave}
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        style={{
          borderRadius: '2px', overflow: 'hidden', position: 'relative', cursor: 'pointer',
          background: 'var(--surface)',
          border: `1px solid ${hovered ? 'var(--accent)' : 'var(--surface2)'}`,
          transition: 'border-color 0.15s ease',
        }}
      >
        {/* Thumbnail */}
        <div style={{ position: 'relative', paddingBottom: '56.25%', overflow: 'hidden', background: 'var(--surface2)' }}>
          {video.thumbnail_url ? (
            <img
              src={video.thumbnail_url}
              alt={video.title}
              loading={aboveFold ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : undefined}
              decoding="async"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <img
              src="/penguin-mark.svg" alt="" aria-hidden="true"
              style={{ position: 'absolute', left: '50%', top: '50%', height: '46%', transform: 'translate(-50%,-50%)', opacity: 0.35 }}
            />
          )}

          {/* Short silent preview that plays while hovering */}
          {hovered && video.preview_url && (
            <video
              src={video.preview_url}
              muted loop playsInline autoPlay preload="none" aria-hidden="true"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}

          {/* Why it made the cut, on hover */}
          {note && hovered && (
            <div style={{
              position: 'absolute', inset: 0, zIndex: 15,
              display: 'flex', alignItems: 'flex-end', padding: '0',
            }}>
              <div style={{
                width: '100%', background: 'rgba(0,0,0,0.92)',
                borderTop: `2px solid ${color}`, padding: '8px 10px',
              }}>
                <p style={{ fontSize: '10px', fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '3px' }}>
                  Why it made the cut
                </p>
                <p style={{ fontSize: '11px', color: '#fff', lineHeight: 1.45 }}>{note}</p>
              </div>
            </div>
          )}

          {/* Duration */}
          {video.duration_seconds && (
            <span style={{ ...tag, bottom: '6px', right: '6px', background: '#000', color: '#fff', textTransform: 'none', letterSpacing: 0, display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Clock size={9} />{fmtDuration(video.duration_seconds)}
            </span>
          )}

          {/* Badges */}
          {isNew(video.created_at) && (
            <span style={{ ...tag, top: '6px', left: '6px', background: '#0f7a55', color: '#fff' }}>New</span>
          )}
          {video.is_premium_only && (
            <span style={{ ...tag, top: '6px', right: '6px', background: '#f5c518', color: '#000' }}>VIP</span>
          )}
          {topHeight >= 720 && (
            <span style={{ ...tag, top: video.is_premium_only ? '27px' : '6px', right: '6px', background: '#000', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}>
              {topHeight >= 2160 ? '4K' : topHeight >= 1080 ? 'FHD' : 'HD'}
            </span>
          )}
          {progress > 0 && (
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '3px', background: 'rgba(255,255,255,0.25)', zIndex: 5 }}>
              <div style={{ width: `${Math.min(100, Math.round(progress * 100))}%`, height: '100%', background: 'var(--accent-fill)' }} />
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ padding: '10px 12px 12px' }}>
          <h2 style={{
            color: 'var(--text)', fontSize: '13px', fontWeight: 600, lineHeight: 1.4, marginBottom: '8px',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {video.title}
          </h2>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text2)' }}>
              <Eye size={11} />{fmtViews(video.view_count)}
            </span>

            {score ? (
              <span style={{ fontSize: '11px', fontWeight: 800, color, whiteSpace: 'nowrap' }}>
                {score}/100
                {scoreLabel(score) && (
                  <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text2)', marginLeft: '5px' }}>
                    {scoreLabel(score)}
                  </span>
                )}
              </span>
            ) : (
              video.categories && (
                <span style={{ fontSize: '11px', color: 'var(--text2)', fontWeight: 600 }}>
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
