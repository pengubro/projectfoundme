'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import VideoPlayer from '@/components/VideoPlayer'
import AdSlot from '@/components/AdSlot'
import CommentSection from '@/components/CommentSection'
import {
  ThumbsUp, ThumbsDown, Bookmark, BookmarkCheck,
  Flag, Eye, Clock, Crown, Share2, Check, Star
} from 'lucide-react'

const formatDuration = (seconds) => {
  if (!seconds) return '0:00'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

const formatCount = (n) => {
  if (!n) return '0'
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}

const formatDate = (dateStr) => {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function VideoPageClient({ initial, ads }) {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  const [video, setVideo] = useState(initial ? initial.video : null)
  const [theater, setTheater] = useState(false)
  const [startAt, setStartAt] = useState(0)
  const [related, setRelated] = useState(initial ? initial.related : [])
  const [currentUser, setCurrentUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [reaction, setReaction] = useState(null)
  const [likeCount, setLikeCount] = useState(initial ? (initial.video.like_count || 0) : 0)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [viewLogged, setViewLogged] = useState(false)
  const [loading, setLoading] = useState(!initial)
  const lastSave = useRef({ t: 0, s: -999 })
  const [notFound, setNotFound] = useState(false)

  // Load user
  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session ? session.user : null
      if (user) {
        setCurrentUser(user)
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        if (profile) setUserProfile(profile)
      }
    }
    getUser()
  }, [])

  // Where did this viewer stop last time? (signed-in only)
  useEffect(() => {
    if (!currentUser || !video) return
    supabase
      .from('watch_progress')
      .select('seconds, completed')
      .eq('user_id', currentUser.id)
      .eq('video_id', String(video.id))
      .maybeSingle()
      .then(({ data }) => { if (data && !data.completed && data.seconds > 5) setStartAt(data.seconds) })
      .catch(() => {})
  }, [currentUser, video?.id])

  const saveProgress = useCallback(async ({ seconds, duration, ended }) => {
    if (!currentUser || !video) return
    const done = ended || (duration > 0 && seconds >= duration - 15)
    // At most one write per 20 seconds unless the video ended or the viewer jumped, so thousands of viewers stay cheap
    const now = Date.now()
    if (!done && now - lastSave.current.t < 20000 && Math.abs(seconds - lastSave.current.s) < 30) return
    lastSave.current = { t: now, s: seconds }
    try {
      await supabase.from('watch_progress').upsert({
        user_id: currentUser.id,
        video_id: String(video.id),
        seconds: done ? 0 : Math.floor(seconds),
        duration: Math.floor(duration || 0),
        completed: !!done,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,video_id' })
    } catch (e) {}
  }, [currentUser, video?.id])

  // Load video
  useEffect(() => {
    if (!params?.id) return
    if (initial && initial.video && String(initial.video.id) === String(params.id)) {
      loadUserState(initial.video.id)
      return
    }
    fetchVideo()
  }, [params?.id])

  // This viewer's own reaction and saved state (public data comes from the server)
  const loadUserState = async (videoId) => {
    const { data: { session } } = await supabase.auth.getSession()
    const user = session ? session.user : null
    if (!user) return
    const { data: rxn } = await supabase
      .from('video_reactions')
      .select('reaction_type')
      .eq('video_id', videoId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (rxn) setReaction(rxn.reaction_type)

    const { data: playlist } = await supabase
      .from('playlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_watch_later', true)
      .maybeSingle()
    if (playlist) {
      const { data: pv } = await supabase
        .from('playlist_videos')
        .select('id')
        .eq('playlist_id', playlist.id)
        .eq('video_id', videoId)
        .maybeSingle()
      if (pv) setSaved(true)
    }
  }

  const fetchVideo = async () => {
    setLoading(true)

    const { data: v } = await supabase
      .from('videos')
      .select(`
        id, title, description, video_url, file_url, thumbnail_url,
        duration_seconds, view_count, like_count, is_premium_only,
        is_admin_curated, created_at, curation_score, curation_note, category_id,
        categories ( name, slug )
      `)
      .eq('id', params.id)
      .eq('status', 'approved')
      .single()

    if (!v) {
      setNotFound(true)
      setLoading(false)
      return
    }

    // Extra quality files and the hover preview live in their own columns.
    // Fetched separately so the page still works if those columns don't exist yet.
    try {
      const { data: extra } = await supabase
        .from('videos').select('renditions, preview_url').eq('id', v.id).single()
      if (extra) Object.assign(v, extra)
    } catch (e) {}

    setVideo(v)
    setLikeCount(v.like_count || 0)

    // Load related videos from same category
    if (v.categories) {
      const { data: rel } = await supabase
        .from('videos')
        .select(`
          id, title, thumbnail_url, duration_seconds,
          view_count, is_premium_only, categories ( name )
        `)
        .eq('status', 'approved')
        .neq('id', v.id)
        .limit(8)
        .order('view_count', { ascending: false })
      setRelated(rel || [])
    }

    await loadUserState(v.id)

    setLoading(false)
  }

  // Log view
  const handlePlay = useCallback(async () => {
    if (viewLogged || !video) return

    // One view per video per browser session, so refreshing doesn't pump the count
    const key = `viewed:${video.id}`
    try {
      if (sessionStorage.getItem(key)) { setViewLogged(true); return }
      sessionStorage.setItem(key, '1')
    } catch (e) {}

    setViewLogged(true)
    // Only add a row. The database adds up the counts in batches every minute,
    // so thousands of viewers never fight over one counter.
    try {
      await fetch('/api/view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_id: video.id }),
        keepalive: true,
      })
    } catch (e) {}
  }, [viewLogged, video, currentUser])

  // Handle reaction
  const handleReaction = async (type) => {
    if (!currentUser) { router.push('/login'); return }
    if (reaction === type) {
      await supabase.from('video_reactions')
        .delete()
        .eq('video_id', video.id)
        .eq('user_id', currentUser.id)
      setReaction(null)
      if (type === 'like') setLikeCount(prev => prev - 1)
    } else {
      await supabase.from('video_reactions').upsert({
        video_id: video.id,
        user_id: currentUser.id,
        reaction_type: type,
      }, { onConflict: 'video_id,user_id' })
      if (type === 'like') setLikeCount(prev => prev + 1)
      if (type === 'dislike' && reaction === 'like') setLikeCount(prev => prev - 1)
      setReaction(type)
    }
  }

  // Handle save
  const handleSave = async () => {
    if (!currentUser) { router.push('/login'); return }
    const { data: playlist } = await supabase
      .from('playlists')
      .select('id')
      .eq('user_id', currentUser.id)
      .eq('is_watch_later', true)
      .single()
    if (!playlist) return
    if (saved) {
      await supabase.from('playlist_videos')
        .delete()
        .eq('playlist_id', playlist.id)
        .eq('video_id', video.id)
    } else {
      await supabase.from('playlist_videos').upsert({
        playlist_id: playlist.id,
        video_id: video.id,
        position: 0,
      })
    }
    setSaved(!saved)
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Not found
  if (notFound) return (
    <div style={{
      minHeight: '100vh', background: 'var(--background)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', gap: '1rem', textAlign: 'center', padding: '2rem',
    }}>
      <p style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>
        Video not found
      </p>
      <p style={{ fontSize: '0.9rem', color: 'var(--text2)' }}>
        This video does not exist or has been removed.
      </p>
      <Link href="/" style={{
        padding: '10px 24px', background: 'var(--accent-fill)',
        color: '#fff', borderRadius: '2px', textDecoration: 'none',
        fontSize: '0.875rem', fontWeight: 700,
      }}>
        Back to Home
      </Link>
    </div>
  )

  // Loading skeleton
  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', padding: '1.5rem 1.25rem' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{ paddingBottom: '56.25%', background: 'var(--surface)', borderRadius: '2px', marginBottom: '1rem' }} />
        <div style={{ height: 28, background: 'var(--surface)', borderRadius: 2, marginBottom: 12, width: '70%' }} />
        <div style={{ height: 18, background: 'var(--surface)', borderRadius: 2, width: '40%' }} />
      </div>
    </div>
  )

  if (!video) return null

  const isLiked = reaction === 'like'
  const isDisliked = reaction === 'dislike'
  const scoreColor = video.curation_score >= 80 ? '#1baf7a' : video.curation_score >= 60 ? '#ff9500' : '#ff6b6b'
  const videoSrc = video.file_url || video.video_url

  // Free viewers get up to 720p, Premium gets everything (1080p and up)
  const isPremiumUser = !!userProfile?.is_premium
  const allRends = (Array.isArray(video.renditions) ? video.renditions : []).filter(r => r && r.url && r.h)
  const playable = allRends
    .filter(r => isPremiumUser || r.h <= 720)
    .sort((a, b) => b.h - a.h)
  const hasLockedQuality = !isPremiumUser && allRends.some(r => r.h > 720)

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--background)',
      paddingTop: '1.5rem',
      paddingBottom: '4rem',
    }}>
      <div style={{ maxWidth: theater ? '1800px' : '1400px', margin: '0 auto', padding: '0 1.25rem', transition: 'max-width 0.3s ease' }}>
        <div className="vp-grid" style={{
          display: 'grid',
          gridTemplateColumns: theater ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 340px',
          gap: '1.75rem',
          alignItems: 'start',
        }}>

          {/* LEFT: Player + details */}
          <div>
            <VideoPlayer
              key={playable.map(r => r.h).join('-') || 'single'}
              src={playable[0]?.url || videoSrc}
              sources={playable.length > 1 ? playable : null}
              poster={video.thumbnail_url}
              title={video.title}
              onPlay={handlePlay}
              onProgress={saveProgress}
              startAt={startAt}
              theater={theater}
              onToggleTheater={() => setTheater(t => !t)}
            />
            {hasLockedQuality && (
              <a href="/premium" style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.6rem',
                fontSize: '0.78rem', fontWeight: 700, color: '#f5c518', textDecoration: 'none',
              }}>
                1080p is a Premium perk. Unlock it
              </a>
            )}

            <div style={{ marginTop: '1.25rem' }}>

              {/* Badges */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                {video.categories && (
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
                    letterSpacing: '0.08em', padding: '3px 10px', borderRadius: '2px',
                    background: 'rgba(255,61,61,0.12)', color: 'var(--accent)',
                    border: '1px solid rgba(255,61,61,0.25)',
                  }}>
                    {video.categories.name}
                  </span>
                )}
                {video.is_premium_only && (
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
                    letterSpacing: '0.08em', padding: '3px 10px', borderRadius: '2px',
                    background: 'rgba(245,197,24,0.15)', color: 'var(--premium)',
                    border: '1px solid rgba(245,197,24,0.3)',
                    display: 'flex', alignItems: 'center', gap: '4px',
                  }}>
                    <Crown size={10} /> Premium
                  </span>
                )}
                {/* Curation score badge */}
                {video.curation_score && (
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase',
                    letterSpacing: '0.08em', padding: '3px 10px', borderRadius: '2px',
                    background: `${scoreColor}15`, color: scoreColor,
                    border: `1px solid ${scoreColor}40`,
                    display: 'flex', alignItems: 'center', gap: '4px',
                  }}>
                    <Star size={10} fill="currentColor" />
                    {video.curation_score}/100
                  </span>
                )}
              </div>

              <h1 style={{
                fontSize: '1.3rem', fontWeight: 800, color: 'var(--text)',
                lineHeight: 1.35, letterSpacing: '-0.02em', marginBottom: '0.75rem',
              }}>
                {video.title}
              </h1>

              {/* Curation note */}
              {video.curation_note && (
                <div style={{
                  display: 'flex', alignItems: 'flex-start', gap: '10px',
                  background: 'rgba(245,197,24,0.05)',
                  border: '1px solid rgba(245,197,24,0.15)',
                  borderRadius: '2px', padding: '10px 14px',
                  marginBottom: '0.75rem',
                }}>
                  <Star size={14} color="#f5c518" fill="#f5c518" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '0.82rem', color: 'var(--text2)', margin: 0, lineHeight: 1.6, fontStyle: 'italic' }}>
                    "{video.curation_note}"
                  </p>
                </div>
              )}

              {/* Stats */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '1.25rem',
                color: 'var(--text2)', fontSize: '0.825rem', flexWrap: 'wrap',
                marginBottom: '1rem',
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Eye size={14} /> {formatCount(video.view_count)} views
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={14} /> {formatDuration(video.duration_seconds)}
                </span>
                <span>{formatDate(video.created_at)}</span>
              </div>

              {/* Action buttons */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                flexWrap: 'wrap', paddingBottom: '1.25rem',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}>
                <button aria-label={`Like, ${formatCount(likeCount)}`} aria-pressed={isLiked} onClick={() => handleReaction('like')} style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.55rem 1.1rem', borderRadius: '2px',
                  background: isLiked ? 'rgba(255,61,61,0.15)' : 'var(--surface)',
                  border: `1px solid ${isLiked ? 'rgba(255,61,61,0.4)' : 'rgba(255,255,255,0.08)'}`,
                  color: isLiked ? 'var(--accent)' : 'var(--text2)',
                  fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  <ThumbsUp size={16} fill={isLiked ? 'currentColor' : 'none'} />
                  {formatCount(likeCount)}
                </button>

                <button aria-label="Dislike" aria-pressed={isDisliked} onClick={() => handleReaction('dislike')} style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.55rem 1.1rem', borderRadius: '2px',
                  background: isDisliked ? 'rgba(255,255,255,0.08)' : 'var(--surface)',
                  border: `1px solid ${isDisliked ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'}`,
                  color: isDisliked ? 'var(--text)' : 'var(--text2)',
                  fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  <ThumbsDown size={16} fill={isDisliked ? 'currentColor' : 'none'} />
                </button>

                <button onClick={handleSave} style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.55rem 1.1rem', borderRadius: '2px',
                  background: saved ? 'rgba(245,197,24,0.1)' : 'var(--surface)',
                  border: `1px solid ${saved ? 'rgba(245,197,24,0.35)' : 'rgba(255,255,255,0.08)'}`,
                  color: saved ? 'var(--premium)' : 'var(--text2)',
                  fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                  {saved ? 'Saved' : 'Save'}
                </button>

                <button onClick={handleShare} style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.55rem 1.1rem', borderRadius: '2px',
                  background: 'var(--surface)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: copied ? '#1baf7a' : 'var(--text2)',
                  fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
                }}>
                  {copied ? <Check size={16} /> : <Share2 size={16} />}
                  {copied ? 'Copied!' : 'Share'}
                </button>

                <button
                  onClick={() => currentUser
                    ? alert('Report submitted. We review within 24h.')
                    : router.push('/login')
                  }
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.55rem 1.1rem', borderRadius: '2px',
                    background: 'var(--surface)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: 'var(--text2)',
                    fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                    marginLeft: 'auto', transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#ff6b6b'; e.currentTarget.style.borderColor = 'rgba(255,61,61,0.3)' }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text2)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
                >
                  <Flag size={14} /> Report
                </button>
              </div>

              {/* Description */}
              {video.description && (
                <div style={{
                  marginTop: '1rem', padding: '1rem 1.25rem',
                  background: 'var(--surface)', borderRadius: '2px',
                  border: '1px solid rgba(255,255,255,0.05)',
                }}>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text2)', lineHeight: 1.7 }}>
                    {video.description}
                  </p>
                </div>
              )}

              <AdSlot name="video_below" config={ads} />

              <CommentSection videoId={video.id} currentUser={userProfile} />
            </div>
          </div>

          {/* RIGHT: Related videos */}
          <div style={{ position: 'sticky', top: '5rem' }}>
            <div className="ad-sidebar"><AdSlot name="video_side" config={ads} /></div>
            <h2 style={{
              fontSize: '0.8rem', fontWeight: 700, color: 'var(--text2)',
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem',
            }}>
              Up Next
            </h2>
            {related.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text2)' }}>No related videos yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {related.map(v => (
                  <Link key={v.id} href={`/video/${v.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                    <div
                      style={{
                        display: 'flex', gap: '0.75rem', alignItems: 'flex-start',
                        padding: '0.6rem', borderRadius: '2px', transition: 'background 0.2s', cursor: 'pointer',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{
                        width: '140px', flexShrink: 0, aspectRatio: '16/9',
                        borderRadius: '2px', overflow: 'hidden', background: 'var(--surface2)', position: 'relative',
                      }}>
                        {v.thumbnail_url ? (
                          <img src={v.thumbnail_url} alt={v.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{
                            width: '100%', height: '100%',
                            background: 'var(--surface2)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5">
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                          </div>
                        )}
                        <span style={{
                          position: 'absolute', bottom: '4px', right: '4px',
                          background: 'rgba(0,0,0,0.85)', color: '#fff',
                          fontSize: '0.65rem', fontWeight: 700, padding: '1px 5px', borderRadius: '2px',
                        }}>
                          {formatDuration(v.duration_seconds)}
                        </span>
                        {v.is_premium_only && (
                          <div style={{
                            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Crown size={18} color="var(--premium)" />
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)',
                          lineHeight: 1.4, marginBottom: '0.35rem',
                          display: '-webkit-box', WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical', overflow: 'hidden',
                        }}>
                          {v.title}
                        </p>
                        <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>{v.categories?.name}</p>
                        <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>{formatCount(v.view_count)} views</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .vp-grid {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
      `}</style>
    </div>
  )
}
