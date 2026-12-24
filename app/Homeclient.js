'use client'
import { useState, useEffect, useRef, useCallback, Fragment } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import VideoCard from '@/components/Videocard'
import SilkBackground from '@/components/SilkBackground'
import AdSlot from '@/components/AdSlot'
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
      padding: '1rem 1.25rem',
      borderRadius: '2px',
      background: 'var(--surface)',
      borderLeft: '3px solid var(--accent)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: '0.75rem',
      opacity: visible ? 1 : 0,
      transition: 'opacity 0.4s ease',
    }}>
      <div>
        <p style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: '2px' }}>
          You've scrolled past {seen} videos.
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--text2)' }}>
          Still with us? The good stuff is just below.
        </p>
      </div>
      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Top rated below
      </span>
    </div>
  )
}

// ── Filter config ──────────────────────────────────────────────────────────────
const FILTERS = [
  { label: 'All' },
  { label: 'Trending' },
  { label: 'Most Viewed' },
  { label: 'New' },
  { label: 'Premium' },
]

// ── Homepage ───────────────────────────────────────────────────────────────────
// ── Tonight's Pick: one hand-picked video, changes every night ───────────────
function TonightsPick({ initialPick }) {
  const [pick, setPick] = useState(initialPick === undefined ? undefined : initialPick) // undefined = loading, null = nothing to show

  useEffect(() => {
    if (initialPick !== undefined) return undefined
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
        <div aria-hidden="true" className="tp-skel" style={{ marginBottom: '24px', borderRadius: '2px', background: 'var(--surface)' }} />
        <style>{`.tp-skel{ min-height: 190px; } @media (max-width: 760px){ .tp-skel{ min-height: 360px; } }`}</style>
      </>
    )
  }

  return (
    <a href={`/video/${pick.id}`} className="tp-wrap" style={{
      display: 'flex', gap: '0', marginBottom: '24px', borderRadius: '2px', overflow: 'hidden', maxHeight: '260px',
      textDecoration: 'none', color: 'inherit',
      background: 'var(--surface)',
      border: '1px solid var(--surface2)',
      borderLeft: '3px solid #f5c518',
    }}>
      <div className="tp-thumb" style={{ position: 'relative', flex: '0 0 clamp(260px, 32%, 340px)', aspectRatio: '16 / 9', background: '#111' }}>
        {pick.thumbnail_url && (
          <img src={pick.thumbnail_url} alt="" loading="lazy" decoding="async"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        )}
        {pick.duration_seconds ? (
          <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(0,0,0,0.8)', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '2px' }}>
            {fmtDuration(pick.duration_seconds)}
          </span>
        ) : null}
      </div>
      <div style={{ flex: 1, padding: '18px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px', minWidth: 0 }}>
        <span style={{ alignSelf: 'flex-start', fontSize: '11px', fontWeight: 800, letterSpacing: '0.1em', color: '#f5c518' }}>
          TONIGHT&rsquo;S PICK
        </span>
        <h2 style={{ fontSize: 'clamp(1.05rem, 1.6vw, 1.35rem)', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em', color: 'var(--text)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {pick.title}
        </h2>
        {pick.curation_note && (
          <p style={{ fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text2)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            &ldquo;{pick.curation_note}&rdquo;
          </p>
        )}
        <span style={{ alignSelf: 'flex-start', marginTop: '2px', background: 'var(--accent-fill)', color: '#fff', fontWeight: 800, fontSize: '0.8rem', padding: '9px 18px', borderRadius: '2px' }}>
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
        const { data: { session } } = await supabase.auth.getSession()
        const user = session ? session.user : null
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

export default function Home({ initial, ads }) {
  const supabase = createClient()
  const [active, setActive] = useState('All')
  const [mounted, setMounted] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [videos, setVideos] = useState(initial ? initial.videos : [])
  const [categories, setCategories] = useState(initial ? initial.categories : [])
  const [activeCategory, setActiveCategory] = useState(null)
  const [loadingVideos, setLoadingVideos] = useState(!initial)
  const [feedError, setFeedError] = useState('')
  const [totalCount, setTotalCount] = useState(initial ? initial.count : 0)
  const skipFirstFetch = useRef(!!initial)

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
    if (!initial || !initial.categories || initial.categories.length === 0) fetchCategories()
  }, [])

  useEffect(() => {
    // the server already rendered the first page of videos, so don't ask for it again
    if (skipFirstFetch.current) { skipFirstFetch.current = false; return }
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
        @keyframes riseIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes cursorBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes pulse { 50%{opacity:0.5} }
        .filter-pill { transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease !important; }
        .hero-wrap { display: flex; align-items: center; justify-content: space-between; gap: 40px; }
        .hero-silk { position: absolute; top: 0; right: 0; bottom: 0; width: 34%; }
        @media(max-width:1000px){ .hero-silk{ display:none } .hero-wrap{ flex-direction: column; align-items: stretch; } .hero-stats{ flex-direction: row !important; flex-wrap: wrap } .hero-stats > div{ flex: 1 1 140px } }
        @media(min-width:1700px){.vgrid{grid-template-columns:repeat(6,1fr)!important}}
        @media(max-width:1200px){.vgrid{grid-template-columns:repeat(4,1fr)!important}}
        @media(max-width:900px){.vgrid{grid-template-columns:repeat(3,1fr)!important}}
        @media(max-width:560px){.vgrid{grid-template-columns:repeat(2,1fr)!important}}
      `}</style>

      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <section style={{
        position: 'relative', overflow: 'hidden',
        background: 'var(--background)',
        borderBottom: '1px solid var(--surface2)',
      }}>
        {/* the satin, kept to one hard-edged panel on the right */}
        <div className="hero-silk" aria-hidden="true" style={{ background: '#1a0505' }}>
          <SilkBackground opacity={0.9} />
        </div>

        <div className="max-w-7xl mx-auto px-4" style={{ position: 'relative', zIndex: 2, paddingTop: '56px', paddingBottom: '52px' }}>
          <div className="hero-wrap">
            <div style={{ maxWidth: '780px' }}>

              <p style={{
                fontSize: 'clamp(1rem,1.5vw,1.1rem)', fontWeight: 500, color: 'var(--text2)',
                margin: '0 0 8px', lineHeight: 1.5,
                animation: 'riseIn 0.5s ease 0.05s both',
              }}>
                The perfect video you've been hunting for
              </p>

              <h1 style={{
                fontSize: 'clamp(2rem,4.4vw,3.4rem)', fontWeight: 900, lineHeight: 1.05,
                letterSpacing: '-0.035em', margin: '0 0 10px', color: 'var(--accent)',
                animation: 'riseIn 0.5s ease 0.12s both',
                display: 'grid',
              }}>
                <span aria-hidden="true" style={{ gridArea: '1 / 1', visibility: 'hidden' }}>{longestPhrase}</span>
                <span style={{ gridArea: '1 / 1' }}>
                  {typewriterText}
                  <span style={{
                    display: 'inline-block', width: '4px', height: '0.8em',
                    background: 'var(--accent-fill)', marginLeft: '4px', verticalAlign: 'middle',
                    animation: 'cursorBlink 1s step-end infinite',
                  }} />
                </span>
              </h1>

              <h2 style={{
                fontSize: 'clamp(1.35rem,2.8vw,2.1rem)', fontWeight: 900, lineHeight: 1.12,
                letterSpacing: '-0.03em', margin: '0 0 6px', color: 'var(--text)',
                animation: 'riseIn 0.5s ease 0.2s both',
              }}>
                Yeah, it's already on the first page of our site.{' '}
                <span style={{ color: 'var(--text2)', fontWeight: 400, fontSize: '0.7em' }}>heheh</span>
              </h2>

              <p style={{
                fontSize: 'clamp(1.05rem,1.8vw,1.35rem)', fontWeight: 700, fontStyle: 'italic',
                color: 'var(--text2)', margin: '0 0 22px',
                animation: 'riseIn 0.5s ease 0.26s both',
              }}>
                You're welcome.
              </p>

              <p style={{
                fontSize: '15px', color: 'var(--text2)', lineHeight: 1.75,
                maxWidth: '540px', margin: 0,
                animation: 'riseIn 0.5s ease 0.32s both',
              }}>
                Every video on xPengu passed a strict human curation filter. Join the community,
                help each other find the best content for your taste, and skip the hours of
                scrolling through low-quality junk.
              </p>
            </div>

            <div className="hero-stats" style={{
              display: 'flex', flexDirection: 'column', gap: '10px',
              minWidth: '230px', animation: 'riseIn 0.5s ease 0.2s both',
            }}>
              {[
                { val: totalCount > 0 ? String(totalCount) : '...', label: 'videos in The Vault', sub: 'handpicked, zero filler' },
                { val: 'Top 1%', label: 'passed curation', sub: 'of everything we watched' },
                { val: 'Weekly', label: 'fresh picks', sub: 'new ones, every week' },
              ].map(({ val, label, sub }) => (
                <div key={label} style={{
                  padding: '14px 18px', borderRadius: '2px',
                  background: 'var(--background)', border: '1px solid var(--surface2)',
                }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text)', lineHeight: 1, letterSpacing: '-0.02em' }}>{val}</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text)', marginTop: '6px' }}>{label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text2)', marginTop: '2px' }}>{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FILTERS + GRID ───────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 py-7">

        <TonightsPick initialPick={initial ? initial.pick : undefined} />

        <PersonalRows supabase={supabase} />

        {/* Sort tabs */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid var(--surface2)' }}>
          <div style={{ display: 'flex', gap: '26px', overflowX: 'auto', scrollbarWidth: 'none' }}>
            {FILTERS.map(f => (
              <button key={f.label} className="filter-pill" onClick={() => setActive(f.label)} style={{
                padding: '10px 0', fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer',
                background: 'none', border: 'none', marginBottom: '-1px', borderRadius: 0,
                color: active === f.label ? 'var(--text)' : 'var(--text2)',
                borderBottom: active === f.label ? '2px solid var(--accent)' : '2px solid transparent',
              }}>
                {f.label}
              </button>
            ))}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text2)' }}>
            {totalCount} videos
          </span>
        </div>

        {/* Category chips from DB (space is reserved so nothing jumps when they load) */}
        {categories.length === 0 && <div aria-hidden="true" style={{ height: '38px', marginBottom: '20px' }} />}
        {categories.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '2px', marginBottom: '20px' }}>
            {[{ id: null, name: 'All' }, ...categories].map(cat => {
              const on = activeCategory === cat.id
              return (
                <button
                  key={cat.id === null ? 'all' : cat.id}
                  className="filter-pill"
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    padding: '7px 13px', borderRadius: '2px', fontSize: '12px', fontWeight: 700,
                    whiteSpace: 'nowrap', cursor: 'pointer',
                    background: on ? 'var(--accent-fill)' : 'transparent',
                    color: on ? '#fff' : 'var(--text2)',
                    border: `1px solid ${on ? 'var(--accent)' : 'var(--surface2)'}`,
                  }}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        )}

        {/* Vault header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 900, color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.14em' }}>
            The Vault
          </h2>
          <div style={{ flex: 1, height: '1px', background: 'var(--surface2)' }} />
        </div>

        {/* Engagement nudge */}
        <NudgeStrip seen={videos.length} />

        {/* Video grid */}
        {(
          loadingVideos ? (
            <div className="vgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '14px' }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} style={{
                  borderRadius: '2px', overflow: 'hidden',
                  background: 'var(--surface)',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}>
                  <div style={{ paddingBottom: '56.25%', background: 'var(--surface2)' }} />
                  <div style={{ padding: '10px 12px 13px' }}>
                    <div style={{ height: 12, background: 'var(--surface2)', borderRadius: 2, marginBottom: 8 }} />
                    <div style={{ height: 10, background: 'var(--surface2)', borderRadius: 2, width: '60%' }} />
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
              {videos.map((v, i) => (
                <Fragment key={v.id}>
                  <VideoCard video={v} index={i} />
                  {/* an ad row after every 12th video, only if one is switched on in Admin */}
                  {(i + 1) % 12 === 0 && i + 1 < videos.length && (
                    <div style={{ gridColumn: '1 / -1' }}><AdSlot name="home_inline" config={ads} /></div>
                  )}
                </Fragment>
              ))}
            </div>
          )
        )}
      </div>
    </main>
  )
}
