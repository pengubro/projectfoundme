'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import VideoCard from '@/components/Videocard'
import SilkBackground from '@/components/SilkBackground'
import Link from 'next/link'
import { Eye, Clock, Flame, Crown, TrendingUp, Sparkles, Star, ChevronRight, Zap, Lock, Bookmark } from 'lucide-react'

// ── Typewriter hook ────────────────────────────────────────────────────────────
function useTypewriter(phrases, { speed = 60, deleteSpeed = 35, pause = 1800 } = {}) {
  // Start with the first phrase already written so the page has a real headline on first paint
  const [displayed, setDisplayed] = useState(phrases[0])
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [charIdx, setCharIdx] = useState(phrases[0].length)
  const [deleting, setDeleting] = useState(false)
  const [waiting, setWaiting] = useState(false)

  useEffect(() => {
    if (waiting) {
      const t = setTimeout(() => { setWaiting(false); setDeleting(true) }, pause)
      return () => clearTimeout(t)
    }
    const current = phrases[phraseIdx]
    if (!deleting) {
      if (charIdx < current.length) {
        const t = setTimeout(() => {
          setDisplayed(current.slice(0, charIdx + 1))
          setCharIdx(c => c + 1)
        }, speed)
        return () => clearTimeout(t)
      } else {
        setWaiting(true)
      }
    } else {
      if (charIdx > 0) {
        const t = setTimeout(() => {
          setDisplayed(current.slice(0, charIdx - 1))
          setCharIdx(c => c - 1)
        }, deleteSpeed)
        return () => clearTimeout(t)
      } else {
        setDeleting(false)
        setPhraseIdx(i => (i + 1) % phrases.length)
      }
    }
  }, [charIdx, deleting, waiting, phraseIdx, phrases, speed, deleteSpeed, pause])

  return displayed
}

// ── Particle network ───────────────────────────────────────────────────────────
// ── Scroll reveal ──────────────────────────────────────────────────────────────
function useScrollReveal(ref) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } }, { threshold: 0.08 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [ref])
  return visible
}

// ── Format helpers ─────────────────────────────────────────────────────────────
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
  return (Date.now() - new Date(dateStr)) < 1000 * 60 * 60 * 24 * 3 // 3 days
}


// ── Engagement nudge strip ─────────────────────────────────────────────────────
function NudgeStrip({ seen }) {
  const ref = useRef(null)
  const visible = useScrollReveal(ref)
  if (seen < 5) return null
  return (
    <div ref={ref} style={{
      margin: '2rem 0',
      padding: '1rem 1.5rem',
      borderRadius: '14px',
      background: 'linear-gradient(135deg, rgba(255,61,61,0.08), rgba(245,197,24,0.05))',
      border: '1px solid rgba(255,61,61,0.15)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: '0.75rem',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(16px)',
      transition: 'all 0.5s ease',
    }}>
      <div>
        <p style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text)', marginBottom: '2px' }}>
          You've scrolled past {seen} videos.
        </p>
        <p style={{ fontSize: '0.78rem', color: 'var(--text2)' }}>
          Still with us? The good stuff is just below.
        </p>
      </div>
      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '4px' }}>
        <Flame size={12} /> Top rated below
      </span>
    </div>
  )
}

// ── Filter config ──────────────────────────────────────────────────────────────
const FILTERS = [
  { label: 'All', icon: <Sparkles size={12} /> },
  { label: 'Trending', icon: <TrendingUp size={12} /> },
  { label: 'Most Viewed', icon: <Eye size={12} /> },
  { label: 'New', icon: <Star size={12} /> },
  { label: 'Premium', icon: <Crown size={12} /> },
]

// ── Homepage ───────────────────────────────────────────────────────────────────
// ── Tonight's Pick: one hand-picked video, changes every night ───────────────
function TonightsPick() {
  const [pick, setPick] = useState(undefined) // undefined = loading, null = nothing to show

  useEffect(() => {
    let cancelled = false
    fetch('/api/feed?kind=pick')
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (!cancelled) setPick(j && j.pick ? j.pick : null) })
      .catch(() => { if (!cancelled) setPick(null) })
    return () => { cancelled = true }
  }, [])

  if (pick === null) return null

  if (pick === undefined) {
    // Keeps the space reserved so the page doesn't jump when the pick arrives
    return (
      <>
        <div aria-hidden="true" className="tp-skel" style={{ marginBottom: '24px', borderRadius: '16px', background: 'var(--surface)' }} />
        <style>{`.tp-skel{ min-height: 190px; } @media (max-width: 760px){ .tp-skel{ min-height: 360px; } }`}</style>
      </>
    )
  }

  return (
    <a href={`/video/${pick.id}`} className="tp-wrap" style={{
      display: 'flex', gap: '0', marginBottom: '24px', borderRadius: '16px', overflow: 'hidden', maxHeight: '260px',
      textDecoration: 'none', color: 'inherit',
      background: 'linear-gradient(135deg, rgba(245,197,24,0.10), rgba(255,61,61,0.08) 60%, var(--surface))',
      border: '1px solid rgba(245,197,24,0.35)',
      boxShadow: '0 12px 40px rgba(255,61,61,0.10)',
    }}>
      <div className="tp-thumb" style={{ position: 'relative', flex: '0 0 clamp(260px, 32%, 340px)', aspectRatio: '16 / 9', background: '#111' }}>
        {pick.thumbnail_url && (
          <img src={pick.thumbnail_url} alt="" loading="lazy" decoding="async"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, transparent 60%, rgba(13,13,13,0.55))' }} />
        {pick.duration_seconds ? (
          <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(0,0,0,0.8)', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '5px' }}>
            {fmtDuration(pick.duration_seconds)}
          </span>
        ) : null}
      </div>
      <div style={{ flex: 1, padding: '18px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px', minWidth: 0 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', alignSelf: 'flex-start', fontSize: '11px', fontWeight: 800, letterSpacing: '0.12em', color: '#f5c518' }}>
          <Crown size={14} /> TONIGHT&rsquo;S PICK
        </span>
        <h2 style={{ fontSize: 'clamp(1.05rem, 1.6vw, 1.35rem)', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em', color: 'var(--text)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {pick.title}
        </h2>
        {pick.curation_note && (
          <p style={{ fontSize: '0.85rem', lineHeight: 1.5, color: '#f5c518', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            &ldquo;{pick.curation_note}&rdquo;
          </p>
        )}
        <span style={{ alignSelf: 'flex-start', marginTop: '2px', background: 'linear-gradient(135deg, #ff3d3d, #cc2200)', color: '#fff', fontWeight: 800, fontSize: '0.8rem', padding: '8px 18px', borderRadius: '10px', boxShadow: '0 8px 24px rgba(255,61,61,0.3)' }}>
          Press play
        </span>
      </div>
      <style>{`@media (max-width: 760px){ .tp-wrap{ flex-direction: column !important; max-height: none !important; } .tp-thumb{ flex: none !important; width: 100%; } }`}</style>
    </a>
  )
}

// ── Personal rows: continue watching + because you watched ─────────────────────
const ROW_SELECT = `
  id, title, thumbnail_url, duration_seconds, view_count, like_count,
  is_premium_only, is_admin_curated, created_at, category_id, curation_score,
  categories ( name )
`

const SAVED_SELECT = `
  added_at,
  videos (
    id, title, thumbnail_url, duration_seconds, view_count, like_count,
    is_premium_only, is_admin_curated, created_at, category_id, curation_score, status,
    categories ( name )
  )
`

function PersonalRows({ supabase }) {
  const [cont, setCont] = useState([])
  const [recs, setRecs] = useState([])
  const [saved, setSaved] = useState([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user || cancelled) return

        // Saved for later (the Watch Later list), works even with no watch history
        try {
          const { data: lists } = await supabase
            .from('playlists').select('id')
            .eq('user_id', user.id).eq('name', 'Watch Later').limit(1)
          const listId = lists && lists[0] && lists[0].id
          if (listId && !cancelled) {
            const { data: sv } = await supabase
              .from('playlist_videos').select(SAVED_SELECT)
              .eq('playlist_id', listId)
              .order('added_at', { ascending: false }).limit(12)
            if (!cancelled) {
              setSaved((sv || []).map(r => r.videos).filter(v => v && v.status === 'approved'))
            }
          }
        } catch (e) {}

        const { data: rows, error } = await supabase
          .from('watch_progress')
          .select('video_id, seconds, duration, completed, updated_at')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(24)
        if (error || !rows || rows.length === 0 || cancelled) return

        const ids = rows.map(r => r.video_id)
        const { data: vids } = await supabase
          .from('videos').select(ROW_SELECT).in('id', ids).eq('status', 'approved')
        if (!vids || cancelled) return

        const byId = new Map(vids.map(v => [String(v.id), v]))
        setCont(
          rows
            .filter(r => !r.completed && r.seconds > 5 && byId.has(String(r.video_id)))
            .slice(0, 8)
            .map(r => ({
              video: byId.get(String(r.video_id)),
              progress: r.duration ? Math.min(1, r.seconds / r.duration) : 0.05,
            }))
        )

        // Taste: the two categories this person watches most
        const counts = {}
        vids.forEach(v => { if (v.category_id) counts[v.category_id] = (counts[v.category_id] || 0) + 1 })
        const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 2)
        if (top.length === 0) return

        const { data: more } = await supabase
          .from('videos').select(ROW_SELECT)
          .eq('status', 'approved').in('category_id', top)
          .order('view_count', { ascending: false }).limit(20)
        if (!more || cancelled) return
        const seen = new Set(ids.map(String))
        setRecs(more.filter(v => !seen.has(String(v.id))).slice(0, 8))
      } catch (e) {}
    }
    load()
    return () => { cancelled = true }
  }, [])

  const row = (icon, title, items, seeAllHref) => (
    <section style={{ marginBottom: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 800, color: 'var(--text)', margin: 0 }}>
          {icon}{title}
        </h2>
        {seeAllHref && (
          <Link href={seeAllHref} style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
            See all
          </Link>
        )}
      </div>
      <div style={{
        display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'min(260px, 72vw)',
        gap: '14px', overflowX: 'auto', paddingBottom: '6px', scrollbarWidth: 'none',
      }}>
        {items.map((it, i) => (
          <div key={it.video.id}>
            <VideoCard video={it.video} index={i} progress={it.progress || 0} />
          </div>
        ))}
      </div>
    </section>
  )

  if (cont.length === 0 && recs.length === 0 && saved.length === 0) return null
  return (
    <div>
      {cont.length > 0 && row(<Clock size={16} color="#ff3d3d" />, 'Where you left off', cont)}
      {saved.length > 0 && row(<Bookmark size={16} color="#2a78d6" />, 'Saved for tonight', saved.map(v => ({ video: v })), '/profile')}
      {recs.length > 0 && row(<Sparkles size={16} color="#f5c518" />, 'Since you liked those', recs.map(v => ({ video: v })))}
    </div>
  )
}

export default function Home() {
  const supabase = createClient()
  const [active, setActive] = useState('All')
  const [mounted, setMounted] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [videos, setVideos] = useState([])
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState(null)
  const [loadingVideos, setLoadingVideos] = useState(true)
  const [feedError, setFeedError] = useState('')
  const [totalCount, setTotalCount] = useState(0)

  const typewriterPhrases = [
    '3 hours across many sites?',
    'all night on Pornhub?',
    'forever on xVideos?',
    'hours on xHamster?',
  ]
  const typewriterText = useTypewriter(typewriterPhrases, { speed: 55, deleteSpeed: 30, pause: 2200 })
  const longestPhrase = typewriterPhrases.reduce((a, b) => (b.length > a.length ? b : a), '')

  useEffect(() => {
    setMounted(true)
    setTimeout(() => setLoaded(true), 80)
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchVideos()
  }, [active, activeCategory])

  const fetchCategories = async () => {
    try {
      const r = await fetch('/api/feed?kind=categories')
      if (r.ok) {
        const j = await r.json()
        if (j.categories) { setCategories(j.categories); return }
      }
    } catch (e) {}
    const { data } = await supabase
      .from('categories')
      .select('id, name, slug')
      .order('display_order', { ascending: true })
    if (data) setCategories(data)
  }

  const fetchVideos = async () => {
    setLoadingVideos(true)

    // Fast path: cached copy from the edge. Falls back to a direct query if it fails.
    try {
      const r = await fetch(`/api/feed?tab=${encodeURIComponent(active)}&category=${encodeURIComponent(activeCategory || '')}`)
      if (r.ok) {
        const j = await r.json()
        setFeedError('')
        setVideos(j.videos || [])
        setTotalCount(j.count || 0)
        setLoadingVideos(false)
        return
      }
    } catch (e) {}

    let query = supabase
      .from('videos')
      .select(`
        id, title, thumbnail_url, duration_seconds, view_count,
        like_count, is_premium_only, is_admin_curated, created_at,
        categories ( name )
      `, { count: 'exact' })
      .eq('status', 'approved')

    // Filter by active category
    if (activeCategory) {
      query = query.eq('category_id', activeCategory)
    }

    // Filter by tab
    if (active === 'Trending') {
      query = query.order('view_count', { ascending: false })
    } else if (active === 'Most Viewed') {
      query = query.order('view_count', { ascending: false })
    } else if (active === 'New') {
      query = query.order('created_at', { ascending: false })
    } else if (active === 'Premium') {
      query = query.eq('is_premium_only', true).order('created_at', { ascending: false })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    query = query.limit(30)

    const { data, count, error } = await query
    setFeedError(error ? error.message : '')
    setVideos(data || [])
    setTotalCount(count || 0)
    setLoadingVideos(false)
  }

  return (
    <main style={{ background: 'var(--background)', minHeight: '100vh' }}>
      <style>{`
        @keyframes pulseRing { 0%{transform:scale(1);opacity:1} 100%{transform:scale(1.05);opacity:0} }
        @keyframes riseIn { from{transform:translateY(14px)} to{transform:translateY(0)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes gradShift { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        @keyframes glowBreath { 0%,100%{opacity:0.5} 50%{opacity:1} }
        @keyframes badgePop { from{opacity:0;transform:scale(0.85)} to{opacity:1;transform:scale(1)} }
        @keyframes livePulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.7)} }
        @keyframes cursorBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        .filter-pill { transition: all 0.22s cubic-bezier(0.34,1.56,0.64,1) !important; }
        .filter-pill:hover { transform: scale(1.07) !important; }
        @media(min-width:1700px){.vgrid{grid-template-columns:repeat(6,1fr)!important}}
        @media(max-width:1200px){.vgrid{grid-template-columns:repeat(4,1fr)!important}}
        @media(max-width:900px){.vgrid{grid-template-columns:repeat(3,1fr)!important}}
        @media(max-width:560px){.vgrid{grid-template-columns:repeat(2,1fr)!important}}
      `}</style>

      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <section style={{
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(160deg,#090000 0%,#140000 45%,#080808 100%)',
        borderBottom: '1px solid rgba(255,61,61,0.1)',
        padding: '52px 24px 48px',
      }}>
        <SilkBackground opacity={0.6} />
        {/* keeps the headline readable on the left, lets the silk glow on the right */}
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(90deg, rgba(9,0,0,0.94) 0%, rgba(9,0,0,0.62) 42%, rgba(9,0,0,0.12) 100%), linear-gradient(180deg, transparent 62%, #0d0d0d 100%)',
        }} />

        <div style={{ position: 'absolute', top: '-100px', right: '15%', width: '600px', height: '400px', pointerEvents: 'none', background: 'radial-gradient(ellipse,rgba(255,61,61,0.07) 0%,transparent 70%)', animation: 'glowBreath 4s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '-80px', left: '5%', width: '400px', height: '300px', pointerEvents: 'none', background: 'radial-gradient(ellipse,rgba(245,197,24,0.04) 0%,transparent 70%)', animation: 'glowBreath 6s ease-in-out infinite 2s' }} />

        <div className="max-w-7xl mx-auto" style={{ position: 'relative', zIndex: 2 }}>

          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '5px 16px', borderRadius: '20px', marginBottom: '24px',
            background: 'rgba(255,61,61,0.08)', border: '1px solid rgba(255,61,61,0.2)',
            color: 'var(--accent)', fontSize: '11px', fontWeight: 800,
            textTransform: 'uppercase', letterSpacing: '0.12em',
            animation: 'badgePop 0.5s ease both',
          }}>
            <Flame size={11} /> Top 1% Only
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '32px' }}>
            <div style={{ maxWidth: '700px' }}>

              {/* Line 1 */}
              <p style={{
                fontSize: 'clamp(1rem,1.6vw,1.15rem)', fontWeight: 500, color: 'var(--text2)',
                margin: '0 0 6px', lineHeight: 1.5,
                animation: 'riseIn 0.6s ease 0.1s both',
              }}>
                The perfect video you've been hunting for
              </p>

              {/* Typewriter line */}
              <h1 style={{
                fontSize: 'clamp(2.2rem,5vw,4rem)', fontWeight: 900, lineHeight: 1.05,
                letterSpacing: '-0.03em', margin: '0 0 8px',
                background: 'linear-gradient(90deg,#ff3d3d 0%,#ff9500 40%,#ff3d3d 100%)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                animation: 'riseIn 0.6s ease 0.2s both',
                display: 'grid',
              }}>
                <span aria-hidden="true" style={{ gridArea: '1 / 1', visibility: 'hidden' }}>{longestPhrase}</span>
                <span style={{ gridArea: '1 / 1' }}>
                {typewriterText}
                <span style={{
                  display: 'inline-block', width: '3px', height: '0.85em',
                  background: '#ff3d3d', marginLeft: '3px', verticalAlign: 'middle',
                  animation: 'cursorBlink 1s step-end infinite',
                  WebkitTextFillColor: '#ff3d3d',
                }} />
                </span>
              </h1>

              {/* Line 3 */}
              <h2 style={{
                fontSize: 'clamp(1.4rem,3vw,2.4rem)', fontWeight: 900, lineHeight: 1.1,
                letterSpacing: '-0.025em', margin: '0 0 4px', color: 'var(--text)',
                animation: 'riseIn 0.6s ease 0.3s both',
              }}>
                Yeah, it's already on the first page on our site.{' '}
                <span style={{ color: 'var(--text2)', fontWeight: 400, fontSize: '0.75em' }}>heheh</span>
              </h2>

              {/* Line 4 */}
              <p style={{
                fontSize: 'clamp(1.1rem,2vw,1.5rem)', fontWeight: 700, fontStyle: 'italic',
                color: 'var(--text2)', margin: '0 0 20px',
                animation: 'riseIn 0.6s ease 0.38s both',
              }}>
                You're welcome.
              </p>

              {/* Body */}
              <p style={{
                fontSize: '13.5px', color: 'var(--text2)', lineHeight: 1.85,
                maxWidth: '560px', margin: 0,
                animation: 'riseIn 0.6s ease 0.48s both',
              }}>
                Every video on xPengu passed a brutal curation filter. Join the community
                to help each other find the best content of your type for free and enjoy
                the top 1% of adult content without wasting hours scrolling through low-quality content.
              </p>
            </div>

            {/* Stat strip */}
            <div style={{
              display: 'flex', flexDirection: 'column', gap: '12px',
              animation: 'riseIn 0.6s ease 0.25s both',
              minWidth: '180px',
            }}>
              {[
                { label: 'Videos in The Vault', val: totalCount > 0 ? String(totalCount) : '...', color: 'var(--text)', sub: 'handpicked, zero filler' },
                { label: 'Passed curation', val: 'top 1%', color: 'var(--accent)', sub: 'of everything' },
                { label: 'Your time saved', val: 'infinite', color: 'var(--premium)', sub: 'hours, at least' },
              ].map(({ label, val, color, sub }) => (
                <div key={label} style={{
                  padding: '16px 20px', borderRadius: '12px',
                  background: 'rgba(20,0,0,0.6)', backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(255,61,61,0.08)',
                }}>
                  <div style={{ fontSize: '10px', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px' }}>{label}</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: '10px', color: 'var(--text2)', marginTop: '4px' }}>{sub}</div>
                </div>
              ))}
              <div style={{
                padding: '12px 20px', borderRadius: '12px',
                background: 'rgba(20,0,0,0.6)', backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,61,61,0.08)',
                display: 'flex', alignItems: 'center', gap: '7px',
                fontSize: '11px', color: 'var(--accent)', fontWeight: 700,
              }}>
                <Zap size={12} fill="currentColor" /> Fresh picks every week
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FILTERS + GRID ───────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 py-7">

        <TonightsPick />

        <PersonalRows supabase={supabase} />

        {/* Sort filters */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '2px' }}>
            {FILTERS.map(f => (
              <button key={f.label} className="filter-pill" onClick={() => setActive(f.label)} style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '8px 18px', borderRadius: '20px',
                fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer',
                background: active === f.label ? 'linear-gradient(135deg,var(--accent),#cc2200)' : 'var(--surface)',
                color: active === f.label ? 'white' : 'var(--text2)',
                border: active === f.label ? 'none' : '1px solid var(--surface2)',
                boxShadow: active === f.label ? '0 4px 18px rgba(255,61,61,0.38)' : 'none',
              }}>
                {f.icon}{f.label}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text2)', padding: '6px 14px', borderRadius: '20px', background: 'var(--surface)', border: '1px solid var(--surface2)' }}>
            {totalCount} videos
          </span>
        </div>

        {/* Category pills from DB (space is reserved so nothing jumps when they load) */}
        {categories.length === 0 && <div aria-hidden="true" style={{ height: '37px', marginBottom: '18px' }} />}
        {categories.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '10px', marginBottom: '18px' }}>
            <button
              className="filter-pill"
              onClick={() => setActiveCategory(null)}
              style={{
                padding: '5px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                whiteSpace: 'nowrap', cursor: 'pointer', border: 'none',
                background: activeCategory === null ? 'rgba(255,61,61,0.15)' : 'var(--surface2)',
                color: activeCategory === null ? 'var(--accent)' : 'var(--text2)',
              }}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                className="filter-pill"
                onClick={() => setActiveCategory(cat.id)}
                style={{
                  padding: '5px 14px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                  whiteSpace: 'nowrap', cursor: 'pointer', border: 'none',
                  background: activeCategory === cat.id ? 'rgba(255,61,61,0.15)' : 'var(--surface2)',
                  color: activeCategory === cat.id ? 'var(--accent)' : 'var(--text2)',
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Vault header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.14em', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Flame size={13} />The Vault
          </span>
          <div style={{ flex: 1, height: '1px', background: 'linear-gradient(90deg,rgba(255,61,61,0.25),transparent)' }} />
          <button style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--accent)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}>
            View All<ChevronRight size={14} />
          </button>
        </div>

        {/* Engagement nudge */}
        <NudgeStrip seen={videos.length} />

        {/* Video grid */}
        {(
          loadingVideos ? (
            <div className="vgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '14px' }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} style={{
                  borderRadius: '10px', overflow: 'hidden',
                  background: 'var(--surface)',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}>
                  <div style={{ paddingBottom: '56.25%', background: 'var(--surface2)' }} />
                  <div style={{ padding: '10px 12px 13px' }}>
                    <div style={{ height: 12, background: 'var(--surface2)', borderRadius: 4, marginBottom: 8 }} />
                    <div style={{ height: 10, background: 'var(--surface2)', borderRadius: 4, width: '60%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text2)' }}>
              <p style={{ fontSize: '1rem', fontWeight: 600 }}>{feedError ? 'Could not load videos.' : 'No videos yet.'}</p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>{feedError ? feedError : 'The vault is being stocked. Check back soon.'}</p>
            </div>
          ) : (
            <div className="vgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '14px' }}>
              {videos.map((v, i) => <VideoCard key={v.id} video={v} index={i} />)}
            </div>
          )
        )}
      </div>
    </main>
  )
}
