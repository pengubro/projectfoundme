'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Link from 'next/link'

// ── Helpers ────────────────────────────────────────────────────────────────────
const timeAgo = (d) => {
  const s = Math.floor((new Date() - new Date(d)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

const fmtDuration = (s) => {
  if (!s) return ''
  const m = Math.floor(s / 60), sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

// ── Shared UI ──────────────────────────────────────────────────────────────────
const Tab = ({ label, active, onClick, count }) => (
  <button
    onClick={onClick}
    style={{
      padding: '10px 20px',
      borderRadius: '10px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: 700,
      background: active ? 'var(--accent)' : 'transparent',
      color: active ? '#fff' : 'var(--text2)',
      transition: 'all 0.15s',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    }}
  >
    {label}
    {count !== undefined && (
      <span style={{
        background: active ? 'rgba(255,255,255,0.25)' : 'var(--surface2)',
        color: active ? '#fff' : 'var(--text2)',
        fontSize: '0.7rem',
        fontWeight: 800,
        padding: '1px 7px',
        borderRadius: '20px',
      }}>
        {count}
      </span>
    )}
  </button>
)

const StatusBadge = ({ status }) => {
  const map = {
    approved: { label: 'Live', color: '#1baf7a', bg: 'rgba(27,175,122,0.12)' },
    pending: { label: 'Pending', color: '#ff9500', bg: 'rgba(255,149,0,0.12)' },
    rejected: { label: 'Rejected', color: '#ff3d3d', bg: 'rgba(255,61,61,0.12)' },
  }
  const s = map[status] || map.pending
  return (
    <span style={{
      fontSize: '0.65rem', fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.07em',
      color: s.color, background: s.bg,
      padding: '2px 8px', borderRadius: '20px',
      border: `1px solid ${s.color}33`,
    }}>
      {s.label}
    </span>
  )
}

// ── Video Card ─────────────────────────────────────────────────────────────────
function VideoCard({ video, showStatus }) {
  return (
    <Link href={`/video/${video.id}`} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--surface)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '14px',
        overflow: 'hidden',
        transition: 'transform 0.2s, border-color 0.2s',
        cursor: 'pointer',
      }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'translateY(-3px)'
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
        }}
      >
        {/* Thumbnail */}
        <div style={{ position: 'relative', paddingBottom: '56.25%', background: 'var(--surface2)' }}>
          {video.thumbnail_url ? (
            <img
              src={video.thumbnail_url}
              alt={video.title}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
          )}
          {video.duration_seconds && (
            <span style={{
              position: 'absolute', bottom: 6, right: 6,
              background: 'rgba(0,0,0,0.85)', color: '#fff',
              fontSize: '0.7rem', fontWeight: 700,
              padding: '2px 6px', borderRadius: '4px',
            }}>
              {fmtDuration(video.duration_seconds)}
            </span>
          )}
          {showStatus && (
            <span style={{ position: 'absolute', top: 6, left: 6 }}>
              <StatusBadge status={video.status} />
            </span>
          )}
        </div>

        {/* Info */}
        <div style={{ padding: '12px' }}>
          <p style={{
            fontSize: '0.875rem', fontWeight: 700,
            color: 'var(--text)', lineHeight: 1.3,
            marginBottom: '6px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {video.title}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
              {video.view_count ? `${video.view_count.toLocaleString()} views` : timeAgo(video.created_at)}
            </span>
            {video.curation_score && (
              <span style={{
                fontSize: '0.7rem', fontWeight: 800,
                color: video.curation_score >= 80 ? '#1baf7a' : video.curation_score >= 60 ? '#ff9500' : '#ff6b6b',
              }}>
                {video.curation_score}/100
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

// ── Saved Videos Tab ───────────────────────────────────────────────────────────
function SavedVideos({ supabase, userId }) {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    fetchSaved()
  }, [userId])

  const fetchSaved = async () => {
    setLoading(true)
    // Get watch later playlist
    const { data: playlist } = await supabase
      .from('playlists')
      .select('id')
      .eq('user_id', userId)
      .eq('name', 'Watch Later')
      .single()

    if (!playlist) {
      setLoading(false)
      return
    }

    const { data } = await supabase
      .from('playlist_videos')
      .select(`
        added_at,
        videos (
          id, title, thumbnail_url, duration_seconds,
          view_count, curation_score, created_at
        )
      `)
      .eq('playlist_id', playlist.id)
      .order('added_at', { ascending: false })

    setVideos((data || []).map(d => d.videos).filter(Boolean))
    setLoading(false)
  }

  if (loading) return (
    <p style={{ color: 'var(--text2)', fontSize: '0.9rem', padding: '2rem 0' }}>Loading saved videos...</p>
  )

  if (videos.length === 0) return (
    <div style={{
      textAlign: 'center', padding: '4rem 2rem',
      background: 'var(--surface)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: '16px',
    }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5" style={{ margin: '0 auto 1rem', display: 'block' }}>
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
      <p style={{ color: 'var(--text2)', fontSize: '0.95rem', fontWeight: 600 }}>No saved videos yet</p>
      <p style={{ color: 'var(--text2)', fontSize: '0.82rem', marginTop: '6px', opacity: 0.7 }}>
        Hit the bookmark icon on any video to save it here
      </p>
    </div>
  )

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
      gap: '1rem',
    }}>
      {videos.map(v => <VideoCard key={v.id} video={v} />)}
    </div>
  )
}

// ── Submitted Videos Tab ───────────────────────────────────────────────────────
function SubmittedVideos({ supabase, userId }) {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (!userId) return
    fetchSubmitted()
  }, [userId])

  const fetchSubmitted = async () => {
    setLoading(true)
    setSubmitError('')
    const { data, error } = await supabase
      .from('videos')
      .select('id, title, thumbnail_url, duration_seconds, status, view_count, curation_score, created_at, rejection_reason')
      .eq('submitted_by', userId)
      .order('created_at', { ascending: false })
    if (error) setSubmitError(error.message)
    setVideos(data || [])
    setLoading(false)
  }

  if (loading) return (
    <p style={{ color: 'var(--text2)', fontSize: '0.9rem', padding: '2rem 0' }}>Loading submissions...</p>
  )

  if (submitError) return (
    <p style={{ color: '#ff6b6b', fontSize: '0.9rem', padding: '2rem 0' }}>Could not load your submissions: {submitError}</p>
  )

  if (videos.length === 0) return (
    <div style={{
      textAlign: 'center', padding: '4rem 2rem',
      background: 'var(--surface)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: '16px',
    }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5" style={{ margin: '0 auto 1rem', display: 'block' }}>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <p style={{ color: 'var(--text2)', fontSize: '0.95rem', fontWeight: 600 }}>No submissions yet</p>
      <p style={{ color: 'var(--text2)', fontSize: '0.82rem', marginTop: '6px', opacity: 0.7 }}>
        Think you found a banger? Submit it and our curator will review it.
      </p>
      <Link href="/submit" style={{
        display: 'inline-block', marginTop: '1.25rem',
        padding: '10px 24px', borderRadius: '10px',
        background: 'var(--accent)', color: '#fff',
        fontSize: '0.875rem', fontWeight: 700,
        textDecoration: 'none',
      }}>
        Submit a Video
      </Link>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {videos.map(v => (
        <div key={v.id} style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          display: 'flex',
          gap: '1rem',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}>
          {/* Thumbnail */}
          <div style={{
            width: 100, height: 60, borderRadius: '8px',
            background: 'var(--surface2)', overflow: 'hidden',
            flexShrink: 0, position: 'relative',
          }}>
            {v.thumbnail_url
              ? <img src={v.thumbnail_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="1.5">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </div>
            }
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                {v.title}
              </p>
              <StatusBadge status={v.status} />
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text2)', margin: 0 }}>
              Submitted {timeAgo(v.created_at)}
              {v.status === 'approved' && v.view_count != null && ` -- ${v.view_count.toLocaleString()} views`}
            </p>
            {v.status === 'rejected' && v.rejection_reason && (
              <p style={{
                fontSize: '0.78rem', color: '#ff6b6b',
                marginTop: '6px',
                background: 'rgba(255,61,61,0.08)',
                borderRadius: '6px',
                padding: '6px 10px',
              }}>
                Rejected: {v.rejection_reason}
              </p>
            )}
          </div>

          {v.status === 'approved' && (
            <Link href={`/video/${v.id}`} style={{
              padding: '6px 14px', borderRadius: '8px',
              background: 'var(--surface2)',
              color: 'var(--text)', fontSize: '0.78rem',
              fontWeight: 600, textDecoration: 'none',
              flexShrink: 0, alignSelf: 'center',
            }}>
              View
            </Link>
          )}
        </div>
      ))}
    </div>
  )
}

// ── Settings Tab ───────────────────────────────────────────────────────────────
function Settings({ supabase, profile, onUpdate }) {
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  const [pwCurrent, setPwCurrent] = useState('')
  const [pwNew, setPwNew] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState(null)

  const saveProfile = async () => {
    setSaving(true)
    setError(null)
    const { error: err } = await supabase
      .from('profiles')
      .update({
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id)
    if (err) {
      setError('Failed to save. Try again.')
    } else {
      setSaved(true)
      onUpdate({ ...profile, display_name: displayName, bio })
      setTimeout(() => setSaved(false), 2500)
    }
    setSaving(false)
  }

  const changePassword = async () => {
    if (pwNew !== pwConfirm) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' })
      return
    }
    if (pwNew.length < 8) {
      setPwMsg({ type: 'error', text: 'Password must be at least 8 characters.' })
      return
    }
    setPwSaving(true)
    const { error: err } = await supabase.auth.updateUser({ password: pwNew })
    if (err) {
      setPwMsg({ type: 'error', text: err.message })
    } else {
      setPwMsg({ type: 'success', text: 'Password updated successfully.' })
      setPwCurrent('')
      setPwNew('')
      setPwConfirm('')
    }
    setPwSaving(false)
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    background: 'var(--surface2)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '10px',
    color: 'var(--text)',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    fontSize: '0.78rem', fontWeight: 700,
    color: 'var(--text2)',
    textTransform: 'uppercase', letterSpacing: '0.07em',
    marginBottom: '8px',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '540px' }}>

      {/* Profile Info */}
      <div style={{
        background: 'var(--surface)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '16px',
        padding: '1.5rem',
      }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)', marginBottom: '1.25rem' }}>
          Profile Info
        </h3>

        <div style={{ marginBottom: '1rem' }}>
          <label style={labelStyle}>Username</label>
          <input
            value={profile?.username || ''}
            disabled
            style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }}
          />
          <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '4px' }}>
            Username cannot be changed.
          </p>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={labelStyle}>Display Name</label>
          <input
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="How you want to appear"
            maxLength={40}
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={labelStyle}>Bio</label>
          <textarea
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Say something about yourself..."
            rows={3}
            maxLength={200}
            style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
          />
          <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '4px', textAlign: 'right' }}>
            {bio.length}/200
          </p>
        </div>

        {error && (
          <p style={{ fontSize: '0.82rem', color: '#ff6b6b', marginBottom: '1rem' }}>{error}</p>
        )}

        <button
          onClick={saveProfile}
          disabled={saving}
          style={{
            padding: '10px 24px',
            background: saved ? '#1baf7a' : 'var(--accent)',
            color: '#fff', border: 'none',
            borderRadius: '10px', fontSize: '0.875rem',
            fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
            opacity: saving ? 0.7 : 1,
            transition: 'background 0.2s',
          }}
        >
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Change Password */}
      <div style={{
        background: 'var(--surface)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '16px',
        padding: '1.5rem',
      }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)', marginBottom: '1.25rem' }}>
          Change Password
        </h3>

        <div style={{ marginBottom: '1rem' }}>
          <label style={labelStyle}>New Password</label>
          <input
            type="password"
            value={pwNew}
            onChange={e => setPwNew(e.target.value)}
            placeholder="Min 8 characters"
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={labelStyle}>Confirm New Password</label>
          <input
            type="password"
            value={pwConfirm}
            onChange={e => setPwConfirm(e.target.value)}
            placeholder="Repeat new password"
            style={inputStyle}
          />
        </div>

        {pwMsg && (
          <p style={{
            fontSize: '0.82rem',
            color: pwMsg.type === 'success' ? '#1baf7a' : '#ff6b6b',
            marginBottom: '1rem',
          }}>
            {pwMsg.text}
          </p>
        )}

        <button
          onClick={changePassword}
          disabled={pwSaving || !pwNew || !pwConfirm}
          style={{
            padding: '10px 24px',
            background: 'var(--surface2)',
            color: 'var(--text)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '10px', fontSize: '0.875rem',
            fontWeight: 700, cursor: (pwSaving || !pwNew) ? 'not-allowed' : 'pointer',
            opacity: (pwSaving || !pwNew) ? 0.6 : 1,
          }}
        >
          {pwSaving ? 'Updating...' : 'Update Password'}
        </button>
      </div>

    </div>
  )
}

// ── Main Profile Page ──────────────────────────────────────────────────────────
export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('saved')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    loadProfile()
  }, [])

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    setProfile(data)
    setLoading(false)
  }

  if (!mounted || loading) return (
    <div style={{
      minHeight: '100vh', background: 'var(--background)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <p style={{ color: 'var(--text2)' }}>Loading...</p>
    </div>
  )

  if (!profile) return null

  // Avatar initials color
  const avatarColor = `hsl(${profile.username?.charCodeAt(0) * 13 % 360}, 60%, 35%)`

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '5rem' }}>

      {/* Profile Header */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2.5rem 1.5rem 0' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1.5rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>

            {/* Avatar */}
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: profile.avatar_url ? 'transparent' : avatarColor,
              overflow: 'hidden', flexShrink: 0,
              border: '3px solid var(--surface2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.75rem', fontWeight: 900, color: '#fff',
              textTransform: 'uppercase',
            }}>
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : profile.username?.[0] || '?'
              }
            </div>

            {/* Name + badges */}
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)', margin: 0 }}>
                  {profile.display_name || profile.username}
                </h1>
                {profile.is_premium && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    padding: '3px 10px', borderRadius: '20px',
                    background: 'rgba(245,197,24,0.12)',
                    border: '1px solid rgba(245,197,24,0.3)',
                    color: '#f5c518', fontSize: '0.72rem', fontWeight: 800,
                    textTransform: 'uppercase', letterSpacing: '0.07em',
                  }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="#f5c518">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    Premium
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text2)', margin: 0 }}>
                @{profile.username}
              </p>
              {profile.bio && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text2)', marginTop: '6px', lineHeight: 1.5 }}>
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Premium CTA if not premium */}
            {!profile.is_premium && (
              <Link href="/premium" style={{
                padding: '10px 20px',
                background: 'linear-gradient(135deg, #f5c518, #ff9500)',
                color: '#000', borderRadius: '10px',
                fontSize: '0.825rem', fontWeight: 800,
                textDecoration: 'none', flexShrink: 0,
                display: 'flex', alignItems: 'center', gap: '6px',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                Go Premium
              </Link>
            )}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '4px' }}>
            <Tab label="Saved Videos" active={tab === 'saved'} onClick={() => setTab('saved')} />
            <Tab label="My Submissions" active={tab === 'submitted'} onClick={() => setTab('submitted')} />
            <Tab label="Settings" active={tab === 'settings'} onClick={() => setTab('settings')} />
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {tab === 'saved' && <SavedVideos supabase={supabase} userId={profile.id} />}
        {tab === 'submitted' && <SubmittedVideos supabase={supabase} userId={profile.id} />}
        {tab === 'settings' && <Settings supabase={supabase} profile={profile} onUpdate={setProfile} />}
      </div>

    </div>
  )
}
