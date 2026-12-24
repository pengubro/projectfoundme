'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { LayoutDashboard, Video, Flag, Users, Shield, Check, X, Eye, Clock, TrendingUp, Crown, AlertTriangle, Trash2, Ban, ChevronDown, RefreshCw, ExternalLink, Mail, FileText, MessageSquare, Megaphone } from 'lucide-react'

// ── Helpers ────────────────────────────────────────────────────────────────────
const fmt = (n) => {
  if (!n) return '0'
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}

const timeAgo = (d) => {
  const s = Math.floor((new Date() - new Date(d)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

const REPORT_SEVERITY = {
  underage_content: { label: 'Underage Content', color: '#ff3d3d', bg: 'rgba(255,61,61,0.15)', priority: 1 },
  non_consensual: { label: 'Non-Consensual', color: '#ff6b35', bg: 'rgba(255,107,53,0.15)', priority: 2 },
  copyright_violation: { label: 'Copyright', color: '#ff9500', bg: 'rgba(255,149,0,0.15)', priority: 3 },
  spam: { label: 'Spam', color: '#888', bg: 'rgba(136,136,136,0.15)', priority: 4 },
  wrong_category: { label: 'Wrong Category', color: '#888', bg: 'rgba(136,136,136,0.15)', priority: 5 },
  other: { label: 'Other', color: '#666', bg: 'rgba(100,100,100,0.15)', priority: 6 },
}

const FEEDBACK_TYPES = {
  general: { label: 'General', color: '#2a78d6', bg: 'rgba(42,120,214,0.12)' },
  bug: { label: 'Bug', color: '#ff3d3d', bg: 'rgba(255,61,61,0.12)' },
  suggestion: { label: 'Suggestion', color: '#1baf7a', bg: 'rgba(27,175,122,0.12)' },
  complaint: { label: 'Complaint', color: '#ff9500', bg: 'rgba(255,149,0,0.12)' },
}

// ── Shared UI ──────────────────────────────────────────────────────────────────
const Badge = ({ children, color = '#888', bg = 'rgba(136,136,136,0.15)' }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center',
    padding: '2px 10px', borderRadius: '2px',
    fontSize: '0.7rem', fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.08em',
    color, background: bg, border: `1px solid ${color}33`,
    whiteSpace: 'nowrap',
  }}>
    {children}
  </span>
)

const Btn = ({ onClick, children, variant = 'default', small, disabled }) => {
  const styles = {
    default: { background: 'var(--surface2)', color: 'var(--text)', border: '1px solid rgba(255,255,255,0.08)' },
    success: { background: 'rgba(27,175,122,0.15)', color: '#1baf7a', border: '1px solid rgba(27,175,122,0.3)' },
    danger: { background: 'rgba(255,61,61,0.12)', color: '#ff6b6b', border: '1px solid rgba(255,61,61,0.25)' },
    primary: { background: 'var(--accent-fill)', color: '#fff', border: 'none' },
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles[variant],
        padding: small ? '5px 12px' : '8px 16px',
        borderRadius: '2px',
        fontSize: small ? '0.75rem' : '0.825rem',
        fontWeight: 700,
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  )
}

const Card = ({ children, style }) => (
  <div style={{
    background: 'var(--surface)',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: '2px',
    padding: '1.5rem',
    ...style,
  }}>
    {children}
  </div>
)

const SectionTitle = ({ children }) => (
  <h2 style={{
    fontSize: '0.72rem', fontWeight: 700, color: 'var(--text2)',
    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1.25rem',
  }}>
    {children}
  </h2>
)

// ── Dashboard ──────────────────────────────────────────────────────────────────
function LoadError({ msg }) {
  if (!msg) return null
  return (
    <div style={{
      background: 'rgba(255,61,61,0.1)', border: '1px solid rgba(255,61,61,0.3)',
      borderRadius: '2px', padding: '0.75rem 1rem', marginBottom: '1rem',
      color: '#ff6b6b', fontSize: '0.85rem', fontWeight: 500,
    }}>
      {msg}
    </div>
  )
}

function Dashboard({ stats, loading }) {
  const statCards = [
    { label: 'Pending Videos', value: stats.pending_submissions, color: '#ff9500', icon: <Clock size={18} /> },
    { label: 'Open Reports', value: stats.open_reports, color: '#ff3d3d', icon: <Flag size={18} /> },
    { label: 'Total Users', value: stats.total_users, color: '#2a78d6', icon: <Users size={18} /> },
    { label: 'Premium Users', value: stats.premium_users, color: '#f5c518', icon: <Crown size={18} /> },
    { label: 'Total Videos', value: stats.total_approved_videos, color: '#1baf7a', icon: <Video size={18} /> },
    { label: 'Open DMCA', value: stats.open_dmca_requests, color: '#ff6b35', icon: <FileText size={18} /> },
  ]

  return (
    <div>
      <SectionTitle>Site Overview</SectionTitle>
      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading stats...</p>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '1rem',
        }}>
          {statCards.map(s => (
            <Card key={s.label} style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.75rem' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '2px',
                  background: `${s.color}18`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: s.color,
                }}>
                  {s.icon}
                </div>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--text)', lineHeight: 1 }}>
                {fmt(s.value || 0)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text2)', marginTop: '0.3rem', fontWeight: 500 }}>
                {s.label}
              </div>
            </Card>
          ))}
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <SectionTitle>Quick Actions</SectionTitle>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Btn variant="primary">
            <Video size={14} /> Review Video Queue
          </Btn>
          <Btn variant="danger">
            <Flag size={14} /> Check Reports
          </Btn>
          <Btn>
            <RefreshCw size={14} /> Refresh Stats
          </Btn>
        </div>
      </div>
    </div>
  )
}

// ── Video Queue (with Approve Modal) ──────────────────────────────────────────
function VideoQueue({ supabase }) {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState([])
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [approveModal, setApproveModal] = useState(null) // video object
  const [curationScore, setCurationScore] = useState(75)
  const [curationNote, setCurationNote] = useState('')
  const [processing, setProcessing] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => { fetchVideos() }, [])

  const fetchVideos = async () => {
    setLoading(true)
    setLoadError('')

    let { data, error } = await supabase
      .from('videos')
      .select(`
        id, title, video_url, thumbnail_url, duration_seconds,
        created_at,
        profiles:submitted_by ( username ),
        categories ( name )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })

    // If the joined query fails, load plain rows and attach username and category ourselves
    if (error) {
      const plain = await supabase
        .from('videos')
        .select('id, title, video_url, thumbnail_url, duration_seconds, created_at, submitted_by, category_id')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })

      if (plain.error) {
        setLoadError(plain.error.message)
        setVideos([])
        setLoading(false)
        return
      }

      const rows = plain.data || []
      const userIds = [...new Set(rows.map(r => r.submitted_by).filter(Boolean))]
      const catIds = [...new Set(rows.map(r => r.category_id).filter(Boolean))]
      const [pr, cr] = await Promise.all([
        userIds.length ? supabase.from('profiles').select('id, username').in('id', userIds) : { data: [] },
        catIds.length ? supabase.from('categories').select('id, name').in('id', catIds) : { data: [] },
      ])
      data = rows.map(r => ({
        ...r,
        profiles: (pr.data || []).find(p => p.id === r.submitted_by) || null,
        categories: (cr.data || []).find(c => c.id === r.category_id) || null,
      }))
    }

    setVideos(data || [])
    setLoading(false)
  }

  // Updates videos and quietly skips optional columns your table doesn't have
  const updateVideos = async (fields, apply) => {
    const f = { ...fields }
    for (let i = 0; i < 6; i++) {
      const { data, error } = await apply(supabase.from('videos').update(f)).select('id')
      if (!error) {
        return (data || []).length ? null : { message: 'Nothing was updated. The database blocked it (admin update policy missing).' }
      }
      const m = error.message.match(/'(\w+)' column/) || error.message.match(/column \w+\.(\w+)/) || error.message.match(/column "?(\w+)"? of/)
      if (m && m[1] in f && m[1] !== 'status') { delete f[m[1]]; continue }
      return error
    }
    return { message: 'Update failed' }
  }

  const openApproveModal = (video) => {
    setApproveModal(video)
    setCurationScore(75)
    setCurationNote('')
  }

  const confirmApprove = async () => {
    if (!approveModal) return
    setProcessing(true)
    const error = await updateVideos({
      status: 'approved',
      reviewed_at: new Date().toISOString(),
      curation_score: curationScore,
      curation_note: curationNote.trim() || null,
    }, q => q.eq('id', approveModal.id))
    if (error) {
      setLoadError('Approve failed: ' + error.message)
      setProcessing(false)
      return
    }
    setApproveModal(null)
    setCurationScore(75)
    setCurationNote('')
    await fetchVideos()
    setProcessing(false)
  }

  const reject = async (id) => {
    if (!rejectReason.trim()) return
    setProcessing(true)
    const error = await updateVideos({
      status: 'rejected',
      rejection_reason: rejectReason,
      reviewed_at: new Date().toISOString(),
    }, q => q.eq('id', id))
    if (error) {
      setLoadError('Reject failed: ' + error.message)
      setProcessing(false)
      return
    }
    setRejectModal(null)
    setRejectReason('')
    await fetchVideos()
    setProcessing(false)
  }

  const approveSelected = async () => {
    setProcessing(true)
    const error = await updateVideos(
      { status: 'approved', reviewed_at: new Date().toISOString() },
      q => q.in('id', selected)
    )
    if (error) {
      setLoadError('Approve failed: ' + error.message)
      setProcessing(false)
      return
    }
    setSelected([])
    await fetchVideos()
    setProcessing(false)
  }

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const fmtDuration = (s) => {
    if (!s) return '--'
    const m = Math.floor(s / 60), sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  // Score color
  const scoreColor = curationScore >= 80 ? '#1baf7a' : curationScore >= 60 ? '#ff9500' : '#ff3d3d'

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <SectionTitle>Pending Submissions ({videos.length})</SectionTitle>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {selected.length > 0 && (
            <Btn variant="success" onClick={approveSelected} disabled={processing}>
              <Check size={13} /> Approve {selected.length} selected
            </Btn>
          )}
          <Btn onClick={fetchVideos}>
            <RefreshCw size={13} /> Refresh
          </Btn>
        </div>
      </div>

      {loadError && (
        <div style={{
          background: 'rgba(255,61,61,0.1)', border: '1px solid rgba(255,61,61,0.3)',
          borderRadius: '2px', padding: '0.75rem 1rem', marginBottom: '1rem',
          color: '#ff6b6b', fontSize: '0.85rem', fontWeight: 500,
        }}>
          {loadError}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading queue...</p>
      ) : videos.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '3rem' }}>
          <Check size={32} color="#1baf7a" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ color: 'var(--text2)' }}>Queue is clear. Nothing pending.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {videos.map(v => (
            <Card key={v.id} style={{
              padding: '1rem 1.25rem',
              border: selected.includes(v.id)
                ? '1px solid rgba(255,61,61,0.3)'
                : '1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                  type="checkbox"
                  checked={selected.includes(v.id)}
                  onChange={() => toggleSelect(v.id)}
                  style={{ marginTop: '4px', accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                <div style={{
                  width: 100, height: 60, borderRadius: '2px', flexShrink: 0,
                  background: 'var(--surface2)', overflow: 'hidden', position: 'relative',
                }}>
                  {v.thumbnail_url
                    ? <img src={v.thumbnail_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Video size={20} color="var(--text2)" />
                      </div>
                  }
                  {v.duration_seconds && (
                    <span style={{
                      position: 'absolute', bottom: 3, right: 3,
                      background: 'rgba(0,0,0,0.85)', color: '#fff',
                      fontSize: '0.65rem', fontWeight: 700, padding: '1px 4px', borderRadius: '2px',
                    }}>
                      {fmtDuration(v.duration_seconds)}
                    </span>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)',
                    marginBottom: '0.3rem', lineHeight: 1.3,
                  }}>
                    {v.title}
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                    {v.categories && <Badge color="#2a78d6" bg="rgba(42,120,214,0.12)">{v.categories.name}</Badge>}
                    <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
                      by {v.profiles?.username || 'unknown'} -- {timeAgo(v.created_at)}
                    </span>
                  </div>
                  <a
                    href={v.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '0.75rem', color: 'var(--accent)',
                      textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px',
                    }}
                  >
                    <ExternalLink size={11} /> Preview video
                  </a>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                  <Btn variant="success" small onClick={() => openApproveModal(v)} disabled={processing}>
                    <Check size={12} /> Approve
                  </Btn>
                  <Btn variant="danger" small onClick={() => setRejectModal(v.id)} disabled={processing}>
                    <X size={12} /> Reject
                  </Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── Approve Modal ── */}
      {approveModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.75)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem',
        }}>
          <div style={{
            background: 'var(--surface)', borderRadius: '2px',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '2rem', width: '100%', maxWidth: '500px',
            boxShadow: 'none',
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
              Approve Video
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text2)', marginBottom: '1.5rem' }}>
              Set a curation score and an optional note explaining why this video made the cut.
              This is shown to users on the video card.
            </p>

            {/* Video title preview */}
            <div style={{
              background: 'var(--surface2)',
              borderRadius: '2px',
              padding: '10px 14px',
              marginBottom: '1.5rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--text)',
            }}>
              {approveModal.title}
            </div>

            {/* Curation Score */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <label style={{
                  fontSize: '0.8rem', fontWeight: 700, color: 'var(--text2)',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                }}>
                  Curation Score
                </label>
                <span style={{
                  fontSize: '1.4rem', fontWeight: 900,
                  color: scoreColor,
                  minWidth: '48px', textAlign: 'right',
                }}>
                  {curationScore}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={curationScore}
                onChange={e => setCurationScore(Number(e.target.value))}
                style={{
                  width: '100%',
                  accentColor: scoreColor,
                  cursor: 'pointer',
                  height: '6px',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
                <span style={{ fontSize: '0.7rem', color: '#ff3d3d' }}>Barely made it</span>
                <span style={{ fontSize: '0.7rem', color: '#ff9500' }}>Solid pick</span>
                <span style={{ fontSize: '0.7rem', color: '#1baf7a' }}>Elite content</span>
              </div>
            </div>

            {/* Curation Note */}
            <div style={{ marginBottom: '1.75rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--text2)',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                marginBottom: '0.6rem',
              }}>
                Why it made the cut
                <span style={{ fontSize: '0.72rem', fontWeight: 400, color: 'var(--text2)', marginLeft: '6px', textTransform: 'none' }}>
                  (optional, shown to users)
                </span>
              </label>
              <textarea
                value={curationNote}
                onChange={e => setCurationNote(e.target.value)}
                placeholder="e.g. Exceptional chemistry, incredible production quality, certified unhinged..."
                rows={3}
                maxLength={200}
                style={{
                  width: '100%', padding: '0.75rem 1rem',
                  background: 'var(--surface2)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '2px', color: 'var(--text)',
                  fontSize: '0.875rem', resize: 'vertical',
                  outline: 'none', fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--text2)', marginTop: '4px' }}>
                {curationNote.length}/200
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <Btn onClick={() => setApproveModal(null)} disabled={processing}>Cancel</Btn>
              <Btn variant="success" onClick={confirmApprove} disabled={processing}>
                <Check size={13} /> Confirm Approve
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Modal ── */}
      {rejectModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem',
        }}>
          <div style={{
            background: 'var(--surface)', borderRadius: '2px',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '1.75rem', width: '100%', maxWidth: '440px',
            boxShadow: 'none',
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)', marginBottom: '1rem' }}>
              Reject Video
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text2)', marginBottom: '1rem' }}>
              Give a reason. This helps submitters improve future submissions.
            </p>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="e.g. Video quality too low, wrong category, watermarked..."
              rows={3}
              style={{
                width: '100%', padding: '0.75rem 1rem',
                background: 'var(--surface2)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '2px', color: 'var(--text)',
                fontSize: '0.875rem', resize: 'vertical',
                outline: 'none', fontFamily: 'inherit',
                marginBottom: '1rem', boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <Btn onClick={() => { setRejectModal(null); setRejectReason('') }}>Cancel</Btn>
              <Btn variant="danger" onClick={() => reject(rejectModal)} disabled={!rejectReason.trim() || processing}>
                <X size={13} /> Confirm Reject
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Reports ────────────────────────────────────────────────────────────────────
function ReportsPanel({ supabase }) {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => { fetchReports() }, [])

  const fetchReports = async () => {
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from('reports')
      .select(`
        id, target_type, target_id, reason, details, created_at,
        profiles:reporter_id ( username )
      `)
      .eq('status', 'open')
      .order('created_at', { ascending: true })
    if (error) setLoadError('Could not load reports: ' + error.message)
    const sorted = (data || []).sort((a, b) =>
      (REPORT_SEVERITY[a.reason]?.priority || 99) - (REPORT_SEVERITY[b.reason]?.priority || 99)
    )
    setReports(sorted)
    setLoading(false)
  }

  const updateStatus = async (id, status) => {
    await supabase.from('reports').update({ status }).eq('id', id)
    await fetchReports()
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <SectionTitle>Open Reports ({reports.length})</SectionTitle>
        <Btn onClick={fetchReports}><RefreshCw size={13} /> Refresh</Btn>
      </div>

      <LoadError msg={loadError} />
      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading reports...</p>
      ) : reports.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '3rem' }}>
          <Shield size={32} color="#1baf7a" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ color: 'var(--text2)' }}>No open reports. Site is clean.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {reports.map(r => {
            const sev = REPORT_SEVERITY[r.reason] || REPORT_SEVERITY.other
            return (
              <Card key={r.id} style={{ padding: '1rem 1.25rem', borderLeft: `3px solid ${sev.color}` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <Badge color={sev.color} bg={sev.bg}>{sev.label}</Badge>
                      <Badge color="#888" bg="rgba(136,136,136,0.1)">{r.target_type}</Badge>
                      {r.reason === 'underage_content' && (
                        <Badge color="#ff3d3d" bg="rgba(255,61,61,0.2)">URGENT -- ACT NOW</Badge>
                      )}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text2)', marginBottom: '0.25rem' }}>
                      Reported by: <strong style={{ color: 'var(--text)' }}>{r.profiles?.username || 'anonymous'}</strong>
                      {' -- '}{timeAgo(r.created_at)}
                    </p>
                    {r.details && (
                      <p style={{ fontSize: '0.825rem', color: 'var(--text)', marginTop: '0.4rem', lineHeight: 1.5 }}>
                        "{r.details}"
                      </p>
                    )}
                    <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.4rem', fontFamily: 'monospace' }}>
                      Target ID: {r.target_id}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <Btn small variant="danger" onClick={() => updateStatus(r.id, 'reviewed')}>
                      <Check size={12} /> Resolved
                    </Btn>
                    <Btn small onClick={() => updateStatus(r.id, 'dismissed')}>
                      <X size={12} /> Dismiss
                    </Btn>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Users ──────────────────────────────────────────────────────────────────────
function UsersPanel({ supabase }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [processing, setProcessing] = useState(null)

  useEffect(() => { fetchUsers() }, [])

  const fetchUsers = async () => {
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, is_premium, is_admin, is_banned, created_at, premium_until')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) setLoadError('Could not load users: ' + error.message)
    setUsers(data || [])
    setLoading(false)
  }

  const togglePremium = async (user) => {
    setProcessing(user.id)
    await supabase.from('profiles').update({
      is_premium: !user.is_premium,
      premium_until: !user.is_premium
        ? new Date(Date.now() + 30 * 86400000).toISOString()
        : null,
    }).eq('id', user.id)
    await fetchUsers()
    setProcessing(null)
  }

  const toggleBan = async (user) => {
    setProcessing(user.id)
    await supabase.from('profiles').update({ is_banned: !user.is_banned }).eq('id', user.id)
    await fetchUsers()
    setProcessing(null)
  }

  const filtered = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <SectionTitle>Users ({users.length})</SectionTitle>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search username..."
            style={{
              padding: '7px 12px', borderRadius: '2px',
              background: 'var(--surface2)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--text)', fontSize: '0.825rem', outline: 'none',
            }}
          />
          <Btn onClick={fetchUsers}><RefreshCw size={13} /></Btn>
        </div>
      </div>

      <LoadError msg={loadError} />
      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading users...</p>
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {['Username', 'Status', 'Joined', 'Actions'].map(h => (
                  <th key={h} style={{
                    padding: '0.75rem 1rem', textAlign: 'left',
                    fontSize: '0.72rem', fontWeight: 700, color: 'var(--text2)',
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u.id} style={{
                  borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  opacity: u.is_banned ? 0.5 : 1,
                }}>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: '2px',
                        background: `hsl(${u.username?.charCodeAt(0) * 13 % 360}, 60%, 35%)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.7rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                        textTransform: 'uppercase',
                      }}>
                        {u.username?.[0] || '?'}
                      </div>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>
                        {u.username}
                      </span>
                      {u.is_admin && <Badge color="#2a78d6" bg="rgba(42,120,214,0.12)">Admin</Badge>}
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {u.is_premium && <Badge color="#f5c518" bg="rgba(245,197,24,0.12)">Premium</Badge>}
                      {u.is_banned && <Badge color="#ff3d3d" bg="rgba(255,61,61,0.12)">Banned</Badge>}
                      {!u.is_premium && !u.is_banned && <Badge>Free</Badge>}
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text2)' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <Btn
                        small
                        variant={u.is_premium ? 'default' : 'success'}
                        onClick={() => togglePremium(u)}
                        disabled={processing === u.id || u.is_admin}
                      >
                        <Crown size={11} />
                        {u.is_premium ? 'Remove Premium' : 'Add Premium'}
                      </Btn>
                      <Btn
                        small
                        variant={u.is_banned ? 'default' : 'danger'}
                        onClick={() => toggleBan(u)}
                        disabled={processing === u.id || u.is_admin}
                      >
                        <Ban size={11} />
                        {u.is_banned ? 'Unban' : 'Ban'}
                      </Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}

// ── DMCA ───────────────────────────────────────────────────────────────────────
function DMCAPanel({ supabase }) {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => { fetchDMCA() }, [])

  const fetchDMCA = async () => {
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from('dmca_requests')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setLoadError('Could not load DMCA requests: ' + error.message)
    setRequests(data || [])
    setLoading(false)
  }

  const updateStatus = async (id, status) => {
    await supabase.from('dmca_requests').update({ status }).eq('id', id)
    await fetchDMCA()
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <SectionTitle>DMCA Requests ({requests.filter(r => r.status === 'open').length} open)</SectionTitle>
        <Btn onClick={fetchDMCA}><RefreshCw size={13} /> Refresh</Btn>
      </div>

      <LoadError msg={loadError} />
      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading...</p>
      ) : requests.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '3rem' }}>
          <Shield size={32} color="#1baf7a" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ color: 'var(--text2)' }}>No DMCA requests yet.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {requests.map(r => (
            <Card key={r.id} style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Badge
                      color={r.status === 'open' ? '#ff9500' : r.status === 'resolved' ? '#1baf7a' : '#888'}
                      bg={r.status === 'open' ? 'rgba(255,149,0,0.12)' : r.status === 'resolved' ? 'rgba(27,175,122,0.12)' : 'rgba(136,136,136,0.12)'}
                    >
                      {r.status}
                    </Badge>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>{timeAgo(r.created_at)}</span>
                  </div>
                  <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)', marginBottom: '0.25rem' }}>
                    {r.complainant_name}
                  </p>
                  <a href={`mailto:${r.complainant_email}`} style={{
                    fontSize: '0.8rem', color: 'var(--accent)', textDecoration: 'none',
                    display: 'inline-flex', alignItems: 'center', gap: '4px', marginBottom: '0.5rem',
                  }}>
                    <Mail size={11} /> {r.complainant_email}
                  </a>
                  {r.video_url && (
                    <p style={{ fontSize: '0.78rem', color: 'var(--text2)', marginBottom: '0.25rem' }}>
                      URL: <a href={r.video_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>{r.video_url}</a>
                    </p>
                  )}
                  <p style={{ fontSize: '0.825rem', color: 'var(--text)', lineHeight: 1.5, marginTop: '0.4rem' }}>
                    {r.description}
                  </p>
                </div>
                {r.status === 'open' && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <Btn small variant="success" onClick={() => updateStatus(r.id, 'resolved')}>
                      <Check size={12} /> Resolved
                    </Btn>
                    <Btn small variant="danger" onClick={() => updateStatus(r.id, 'rejected')}>
                      <X size={12} /> Reject
                    </Btn>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Feedback Panel ─────────────────────────────────────────────────────────────
function FeedbackPanel({ supabase }) {
  const [feedback, setFeedback] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('all') // all | unread | general | bug | suggestion | complaint

  useEffect(() => { fetchFeedback() }, [])

  const fetchFeedback = async () => {
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from('feedback')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setLoadError('Could not load feedback: ' + error.message)
    setFeedback(data || [])
    setLoading(false)
  }

  const updateStatus = async (id, status) => {
    await supabase.from('feedback').update({ status }).eq('id', id)
    setFeedback(prev => prev.map(f => f.id === id ? { ...f, status } : f))
  }

  const unreadCount = feedback.filter(f => f.status === 'unread').length

  const filtered = feedback.filter(f => {
    if (filter === 'unread') return f.status === 'unread'
    if (filter === 'all') return true
    return f.type === filter
  })

  const filters = [
    { id: 'all', label: `All (${feedback.length})` },
    { id: 'unread', label: `Unread (${unreadCount})` },
    { id: 'bug', label: 'Bugs' },
    { id: 'suggestion', label: 'Suggestions' },
    { id: 'complaint', label: 'Complaints' },
    { id: 'general', label: 'General' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <SectionTitle>
          User Feedback
          {unreadCount > 0 && (
            <span style={{
              marginLeft: '8px',
              background: 'var(--accent-fill)', color: '#fff',
              fontSize: '0.65rem', fontWeight: 800,
              padding: '2px 7px', borderRadius: '2px',
              verticalAlign: 'middle',
            }}>
              {unreadCount} new
            </span>
          )}
        </SectionTitle>
        <Btn onClick={fetchFeedback}><RefreshCw size={13} /> Refresh</Btn>
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {filters.map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            style={{
              padding: '5px 14px', borderRadius: '2px', border: '1px solid',
              borderColor: filter === f.id ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
              background: filter === f.id ? 'var(--accent-fill)' : 'transparent',
              color: filter === f.id ? '#fff' : 'var(--text2)',
              fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <LoadError msg={loadError} />
      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading feedback...</p>
      ) : filtered.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '3rem' }}>
          <MessageSquare size={32} color="var(--text2)" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ color: 'var(--text2)' }}>No feedback here yet.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map(f => {
            const typeInfo = FEEDBACK_TYPES[f.type] || FEEDBACK_TYPES.general
            const isUnread = f.status === 'unread'
            return (
              <Card key={f.id} style={{
                padding: '1.1rem 1.25rem',
                border: isUnread
                  ? '1px solid rgba(255,255,255,0.12)'
                  : '1px solid rgba(255,255,255,0.04)',
                opacity: f.status === 'resolved' ? 0.55 : 1,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                      <Badge color={typeInfo.color} bg={typeInfo.bg}>{typeInfo.label}</Badge>
                      {isUnread && <Badge color="#fff" bg="rgba(255,255,255,0.1)">New</Badge>}
                      <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
                        {f.username ? `@${f.username}` : 'Anonymous'} -- {timeAgo(f.created_at)}
                      </span>
                    </div>
                    <p style={{
                      fontSize: '0.9rem', color: 'var(--text)',
                      lineHeight: 1.6, margin: 0,
                    }}>
                      {f.message}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0, flexWrap: 'wrap' }}>
                    {f.status !== 'resolved' && (
                      <Btn small variant="success" onClick={() => updateStatus(f.id, 'resolved')}>
                        <Check size={12} /> Resolve
                      </Btn>
                    )}
                    {isUnread && (
                      <Btn small onClick={() => updateStatus(f.id, 'read')}>
                        <Eye size={12} /> Mark Read
                      </Btn>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Main Admin Page ────────────────────────────────────────────────────────────
// ── Videos: edit, rate, unpublish or delete anything already on the site ──────
function VideosPanel({ supabase }) {
  const [videos, setVideos] = useState([])
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [unratedOnly, setUnratedOnly] = useState(false)
  const [records, setRecords] = useState({})
  const [noRecordOnly, setNoRecordOnly] = useState(false)
  const [bulk, setBulk] = useState(null)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    setLoadError('')
    const [vRes, cRes, rRes] = await Promise.all([
      supabase.from('videos').select('*').order('created_at', { ascending: false }).limit(300),
      supabase.from('categories').select('id, name').order('name'),
      supabase.from('video_records').select('*'),
    ])
    const rmap = {}
    ;(rRes.data || []).forEach(r => { rmap[r.video_id] = r })
    setRecords(rmap)
    if (vRes.error) setLoadError('Could not load videos: ' + vRes.error.message)
    setVideos(vRes.data || [])
    setCats(cRes.data || [])
    setLoading(false)
  }

  const catName = (id) => (cats.find(c => c.id === id) || {}).name || 'No category'

  const filtered = videos.filter(v => {
    if (search && !String(v.title || '').toLowerCase().includes(search.toLowerCase())) return false
    if (statusFilter !== 'all' && v.status !== statusFilter) return false
    if (unratedOnly && v.curation_score != null) return false
    if (noRecordOnly && records[v.id]) return false
    return true
  })
  const noRecordCount = videos.filter(v => !records[v.id]).length
  const unratedCount = videos.filter(v => v.status === 'approved' && v.curation_score == null).length

  const save = async () => {
    const title = (editing.title || '').trim()
    if (!title) { setMsg('Title cannot be empty.'); return }
    if (title.length > 150) { setMsg('Title is too long (150 max).'); return }
    setSaving(true)
    setMsg('')
    const score = editing.curation_score === null || editing.curation_score === '' ? null : Number(editing.curation_score)
    const { error } = await supabase.from('videos').update({
      title,
      category_id: editing.category_id || null,
      curation_score: score,
      curation_note: (editing.curation_note || '').trim() || null,
      is_premium_only: !!editing.is_premium_only,
      status: editing.status,
    }).eq('id', editing.id)
    let recError = null
    const r = editing._rec
    if (!error && r && r.source_type) {
      const { data: { session } } = await supabase.auth.getSession()
      const { error: e2 } = await supabase.from('video_records').upsert({
        video_id: editing.id,
        source_type: r.source_type,
        source_notes: (r.source_notes || '').trim().slice(0, 500),
        performers_verified: !!r.performers_verified,
        confirmed_at: r.performers_verified ? (r.confirmed_at || new Date().toISOString()) : null,
        confirmed_by: session ? session.user.id : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'video_id' })
      recError = e2
    }
    if (error) setMsg('Could not save: ' + error.message)
    else if (recError) setMsg('Video saved, but the source record failed: ' + recError.message + ' (run video-records.sql?)')
    else { setMsg('Saved.'); setEditing(null); await load() }
    setSaving(false)
  }

  // Fill the record for every video that has none (only if you truly know the source)
  const fillMissing = async () => {
    if (!bulk || !bulk.performers_verified) { setMsg('Tick the confirmation first.'); return }
    const todo = videos.filter(v => !records[v.id])
    if (todo.length === 0) { setBulk(null); return }
    setSaving(true)
    setMsg('')
    const { data: { session } } = await supabase.auth.getSession()
    const now = new Date().toISOString()
    const rows = todo.map(v => ({
      video_id: v.id, source_type: bulk.source_type, source_notes: (bulk.source_notes || '').trim().slice(0, 500),
      performers_verified: true, confirmed_at: now, confirmed_by: session ? session.user.id : null, updated_at: now,
    }))
    const { error } = await supabase.from('video_records').upsert(rows, { onConflict: 'video_id' })
    if (error) setMsg('Could not fill records: ' + error.message)
    else { setMsg(`Filled ${rows.length} records.`); setBulk(null); await load() }
    setSaving(false)
  }

  // Download every record as a spreadsheet file (for a lawyer, an ad network or a payment provider)
  const exportCsv = () => {
    const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'
    const head = ['video_id', 'title', 'status', 'uploaded', 'source_type', 'source_notes', 'performers_verified', 'confirmed_at']
    const lines = [head.join(',')]
    videos.forEach(v => {
      const r = records[v.id] || {}
      lines.push([v.id, v.title, v.status, v.created_at, r.source_type || '', r.source_notes || '', r.performers_verified ? 'yes' : 'no', r.confirmed_at || ''].map(esc).join(','))
    })
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `xpengu-video-records-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const remove = async (v) => {
    if (!window.confirm(`Delete "${v.title}" for good?\n\nThis also deletes the video and thumbnail files and cannot be undone. To just hide it, set the status to "rejected" instead.`)) return
    setSaving(true)
    setMsg('')
    try {
      const res = await fetch('/api/admin-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: v.id }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) setMsg(j.error || 'Delete failed.')
      else {
        setMsg(`Deleted. Files removed: ${j.removed}${j.failed ? `, could not remove ${j.failed} (check R2)` : ''}.`)
        setEditing(null)
        await load()
      }
    } catch (e) {
      setMsg('Network error. Nothing was deleted.')
    }
    setSaving(false)
  }

  const field = {
    width: '100%', padding: '9px 12px', borderRadius: '2px',
    background: 'var(--surface2)', border: '1px solid rgba(255,255,255,0.08)',
    color: 'var(--text)', fontSize: '0.875rem', outline: 'none',
  }
  const label = { display: 'block', fontSize: '0.72rem', fontWeight: 800, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px' }
  const scoreCol = (n) => (n >= 80 ? '#1baf7a' : n >= 60 ? '#ff9500' : '#ff6b6b')
  const statusCol = { approved: '#1baf7a', pending: '#ff9500', rejected: '#ff6b6b' }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <SectionTitle>Videos ({videos.length})</SectionTitle>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search title..." style={{ ...field, width: '220px' }} />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...field, width: 'auto' }}>
            <option value="all">All statuses</option>
            <option value="approved">Live</option>
            <option value="pending">Pending</option>
            <option value="rejected">Hidden</option>
          </select>
          <Btn onClick={() => setUnratedOnly(!unratedOnly)} variant={unratedOnly ? 'primary' : 'default'}>
            No score ({unratedCount})
          </Btn>
          <Btn onClick={() => setNoRecordOnly(!noRecordOnly)} variant={noRecordOnly ? 'primary' : 'default'}>
            No source ({noRecordCount})
          </Btn>
          <Btn onClick={exportCsv}>Export records</Btn>
          <Btn onClick={load}><RefreshCw size={13} /></Btn>
          <a href="/submit/batch" style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 12px', background: 'var(--accent-fill)', color: '#fff', borderRadius: '2px', fontSize: '0.8rem', fontWeight: 800, textDecoration: 'none' }}>Batch upload</a>
        </div>
      </div>

      <LoadError msg={loadError} />
      {msg && (
        <p style={{ margin: '0 0 1rem', padding: '10px 14px', borderRadius: '2px', fontSize: '0.85rem', background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)' }}>
          {msg}
        </p>
      )}

      {noRecordCount > 0 && !editing && (
        <Card style={{ marginBottom: '1.25rem', borderLeft: '3px solid #ff9500' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text)', lineHeight: 1.6, margin: 0 }}>
            {noRecordCount} {noRecordCount === 1 ? 'video has' : 'videos have'} no source record. Ad networks and lawyers will ask where each video came from, so fill these in.
            {!bulk && <> <button onClick={() => setBulk({ source_type: 'original', source_notes: '', performers_verified: false })} style={{ background: 'none', border: 'none', color: 'var(--accent)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.85rem', padding: 0 }}>Fill them all at once</button></>}
          </p>
          {bulk && (
            <div style={{ marginTop: '0.9rem', display: 'grid', gap: '0.6rem' }}>
              <select value={bulk.source_type} onChange={e => setBulk({ ...bulk, source_type: e.target.value })} style={field}>
                <option value="original">I made it or own it</option>
                <option value="licensed">Licensed from a producer or studio</option>
                <option value="contributor">Sent in by a contributor</option>
                <option value="other">Other</option>
              </select>
              <input value={bulk.source_notes} onChange={e => setBulk({ ...bulk, source_notes: e.target.value })} maxLength={500} placeholder="Notes (private): who, contract or reference" style={field} />
              <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.82rem', color: 'var(--text)', lineHeight: 1.5 }}>
                <input type="checkbox" checked={bulk.performers_verified} onChange={e => setBulk({ ...bulk, performers_verified: e.target.checked })} style={{ marginTop: '3px' }} />
                I really know this is true for all {noRecordCount} videos: everyone in them is 18 or older, agreed to it, and I have the right to publish them. If it is not true for some, leave this and edit them one by one.
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Btn variant="primary" onClick={fillMissing} disabled={saving}>Save records</Btn>
                <Btn onClick={() => setBulk(null)} disabled={saving}>Cancel</Btn>
              </div>
            </div>
          )}
        </Card>
      )}

      {editing && (
        <Card style={{ marginBottom: '1.5rem', borderLeft: '3px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)' }}>Edit video</h3>
            <a href={`/video/${editing.id}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.78rem', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              Open page <ExternalLink size={12} />
            </a>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div>
              <span style={label}>Title</span>
              <input value={editing.title || ''} onChange={e => setEditing({ ...editing, title: e.target.value })} maxLength={150} style={field} />
            </div>
            <div>
              <span style={label}>Category</span>
              <select value={editing.category_id || ''} onChange={e => setEditing({ ...editing, category_id: e.target.value })} style={field}>
                <option value="">No category</option>
                {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <span style={label}>Status</span>
              <select value={editing.status || 'approved'} onChange={e => setEditing({ ...editing, status: e.target.value })} style={field}>
                <option value="approved">Live (visible to everyone)</option>
                <option value="pending">Pending (hidden, waiting)</option>
                <option value="rejected">Hidden (rejected)</option>
              </select>
            </div>
            <div>
              <span style={label}>Access</span>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: 'var(--text)', padding: '9px 0' }}>
                <input type="checkbox" checked={!!editing.is_premium_only} onChange={e => setEditing({ ...editing, is_premium_only: e.target.checked })} />
                Premium only
              </label>
            </div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <span style={label}>
              Curation score {editing.curation_score != null && <span style={{ color: scoreCol(editing.curation_score), marginLeft: '6px' }}>{editing.curation_score}/100</span>}
            </span>
            {editing.curation_score == null ? (
              <Btn small onClick={() => setEditing({ ...editing, curation_score: 75 })}>Add a score</Btn>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <input type="range" min="0" max="100" step="1" value={editing.curation_score}
                  onChange={e => setEditing({ ...editing, curation_score: Number(e.target.value) })}
                  aria-label="Curation score" style={{ flex: 1, accentColor: scoreCol(editing.curation_score) }} />
                <Btn small onClick={() => setEditing({ ...editing, curation_score: null })}>Remove score</Btn>
              </div>
            )}
          </div>

          <div style={{ marginTop: '1rem' }}>
            <span style={label}>Curator note (shown on Tonight&apos;s Pick and hover)</span>
            <textarea value={editing.curation_note || ''} onChange={e => setEditing({ ...editing, curation_note: e.target.value })}
              maxLength={200} rows={2} style={{ ...field, resize: 'vertical' }} />
          </div>

          <div style={{ marginTop: '1rem', padding: '0.9rem 1rem', border: '1px solid var(--surface2)', borderRadius: '2px' }}>
            <span style={label}>Source record (private)</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
              <select value={(editing._rec && editing._rec.source_type) || ''} onChange={e => setEditing({ ...editing, _rec: { ...(editing._rec || {}), source_type: e.target.value } })} style={field}>
                <option value="">No record yet</option>
                <option value="original">I made it or own it</option>
                <option value="licensed">Licensed from a producer or studio</option>
                <option value="contributor">Sent in by a contributor</option>
                <option value="other">Other</option>
              </select>
              <input value={(editing._rec && editing._rec.source_notes) || ''} onChange={e => setEditing({ ...editing, _rec: { ...(editing._rec || {}), source_notes: e.target.value } })} maxLength={500} placeholder="Who, contract or reference" style={field} />
            </div>
            <label style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.82rem', color: 'var(--text)', marginTop: '0.6rem' }}>
              <input type="checkbox" checked={!!(editing._rec && editing._rec.performers_verified)} onChange={e => setEditing({ ...editing, _rec: { ...(editing._rec || {}), performers_verified: e.target.checked } })} />
              Everyone in it is 18+ and consented, and I have the right to publish it
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1.25rem', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Btn variant="primary" onClick={save} disabled={saving}>{saving ? 'Working...' : 'Save'}</Btn>
              <Btn onClick={() => { setEditing(null); setMsg('') }} disabled={saving}>Cancel</Btn>
            </div>
            <Btn variant="danger" onClick={() => remove(editing)} disabled={saving}><Trash2 size={13} /> Delete forever</Btn>
          </div>
        </Card>
      )}

      {loading ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading videos...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>No videos match.</p>
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {filtered.map((v, i) => (
            <div key={v.id} style={{
              display: 'flex', alignItems: 'center', gap: '14px', padding: '10px 14px', flexWrap: 'wrap',
              borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.06)',
              background: editing && editing.id === v.id ? 'var(--surface2)' : 'transparent',
            }}>
              <div style={{ width: '96px', height: '54px', background: 'var(--surface2)', flexShrink: 0, overflow: 'hidden' }}>
                {v.thumbnail_url && <img src={v.thumbnail_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />}
              </div>
              <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.title}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text2)', marginTop: '3px' }}>
                  <span style={{ color: statusCol[v.status] || 'var(--text2)', fontWeight: 700 }}>{v.status === 'approved' ? 'Live' : v.status === 'rejected' ? 'Hidden' : v.status}</span>
                  {' · '}{catName(v.category_id)}
                  {v.is_premium_only ? ' · Premium' : ''}
                  {' · '}{fmt(v.view_count)} views
                  {' · '}{timeAgo(v.created_at)}
                  {!records[v.id] && <span style={{ color: '#ff9500', fontWeight: 700 }}>{' · '}no source record</span>}
                </p>
              </div>
              <div style={{ width: '70px', textAlign: 'right', fontSize: '0.8rem', fontWeight: 800, color: v.curation_score == null ? 'var(--text2)' : scoreCol(v.curation_score) }}>
                {v.curation_score == null ? 'no score' : `${v.curation_score}/100`}
              </div>
              <Btn small onClick={() => { setEditing({ ...v, _rec: records[v.id] || { source_type: '', source_notes: '', performers_verified: false } }); setMsg(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</Btn>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

// ── Insights: what people watch, join and search for ─────────────────────────
function InsightsPanel({ supabase }) {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async (d) => {
    setLoading(true)
    setError('')
    const { data: res, error: err } = await supabase.rpc('admin_insights', { p_days: d })
    if (err) {
      setError(/admin_insights|function/i.test(err.message)
        ? 'Insights are not set up yet. Run insights.sql in the Supabase SQL Editor, then refresh.'
        : 'Could not load insights: ' + err.message)
      setData(null)
    } else setData(res)
    setLoading(false)
  }
  useEffect(() => { load(days) }, [days])

  const tile = (label, value, hint) => (
    <Card style={{ padding: '1rem 1.1rem' }}>
      <p style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</p>
      <p style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--text)', lineHeight: 1.1, margin: '4px 0 2px' }}>{fmt(value)}</p>
      {hint && <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>{hint}</p>}
    </Card>
  )

  const series = data ? data.views_by_day : []
  const maxViews = Math.max(1, ...series.map(s => s.views))
  const maxTop = data && data.top_videos.length ? Math.max(1, ...data.top_videos.map(v => v.views)) : 1
  const heading = { fontSize: '0.8rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text)', marginBottom: '0.75rem' }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <SectionTitle>Insights</SectionTitle>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[7, 30, 90].map(d => (
            <Btn key={d} variant={days === d ? 'primary' : 'default'} onClick={() => setDays(d)}>{d} days</Btn>
          ))}
          <Btn onClick={() => load(days)}><RefreshCw size={13} /></Btn>
        </div>
      </div>

      <LoadError msg={error} />
      {loading && !data && <p style={{ color: 'var(--text2)' }}>Loading...</p>}

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {tile('Views', data.totals.views, `last ${data.days} days`)}
            {tile('New members', data.totals.signups, `last ${data.days} days`)}
            {tile('Searches', data.totals.searches, `${data.totals.zero_searches} found nothing`)}
            {tile('Videos live', data.totals.videos_live)}
          </div>

          <Card style={{ marginBottom: '1.25rem' }}>
            <h3 style={heading}>Views per day</h3>
            {data.totals.views === 0 ? (
              <p style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>No views counted yet. Counting starts once the new code is live and insights.sql has been run.</p>
            ) : (
              <>
                <svg viewBox={`0 0 ${series.length * 10} 100`} preserveAspectRatio="none" role="img"
                  aria-label={`Views per day over the last ${data.days} days`} style={{ width: '100%', height: '140px', display: 'block' }}>
                  {series.map((s, i) => {
                    const h = Math.max(1, (s.views / maxViews) * 96)
                    return <rect key={s.day} x={i * 10 + 1} y={100 - h} width="8" height={h} fill="var(--accent)"><title>{`${s.day}: ${s.views} views`}</title></rect>
                  })}
                </svg>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text2)', marginTop: '6px' }}>
                  <span>{series[0] && series[0].day}</span>
                  <span>peak {fmt(maxViews)} a day</span>
                  <span>{series[series.length - 1] && series[series.length - 1].day}</span>
                </div>
              </>
            )}
          </Card>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
            <Card>
              <h3 style={heading}>Most watched</h3>
              {data.top_videos.length === 0 ? <p style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>Nothing yet.</p> : data.top_videos.map(v => (
                <div key={v.id} style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '0.85rem' }}>
                    <a href={`/video/${v.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.title}</a>
                    <span style={{ color: 'var(--text2)', flexShrink: 0 }}>{fmt(v.views)}</span>
                  </div>
                  <div style={{ height: '3px', background: 'var(--surface2)', marginTop: '4px' }}><div style={{ width: `${(v.views / maxTop) * 100}%`, height: '100%', background: 'var(--accent)' }} /></div>
                </div>
              ))}
            </Card>

            <Card style={{ borderLeft: '3px solid #f5c518' }}>
              <h3 style={heading}>Searched, found nothing</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text2)', marginBottom: '0.75rem' }}>People want these. Upload something that matches and you win those visitors.</p>
              {data.zero_searches.length === 0 ? <p style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>Nothing missing so far.</p> : data.zero_searches.map(s => (
                <div key={s.term} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '5px 0', borderTop: '1px solid var(--surface2)' }}>
                  <span style={{ color: 'var(--text)' }}>{s.term}</span><span style={{ color: '#f5c518', fontWeight: 700 }}>{s.n}x</span>
                </div>
              ))}
            </Card>

            <Card>
              <h3 style={heading}>Top searches</h3>
              {data.top_searches.length === 0 ? <p style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>No searches yet.</p> : data.top_searches.map(s => (
                <div key={s.term} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '5px 0', borderTop: '1px solid var(--surface2)' }}>
                  <span style={{ color: 'var(--text)' }}>{s.term}</span>
                  <span style={{ color: 'var(--text2)' }}>{s.n}x · {s.avg_results} results</span>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

// ── Ads: paste a network's code, switch a slot on, done (no redeploy) ──────────
function AdsPanel({ supabase }) {
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [savingSlot, setSavingSlot] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.from('ad_slots').select('*').order('slot')
    if (err) setError(/ad_slots|relation/i.test(err.message) ? 'Ads are not set up yet. Run ads.sql in the Supabase SQL Editor, then refresh.' : 'Could not load ad slots: ' + err.message)
    setSlots(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const edit = (slot, changes) => setSlots(list => list.map(s => (s.slot === slot ? { ...s, ...changes, _dirty: true } : s)))

  const save = async (s) => {
    setSavingSlot(s.slot)
    setMsg('')
    if (s.enabled && !(s.snippet || '').trim()) {
      setMsg(`"${s.label}": paste the network's code before switching it on.`)
      setSavingSlot('')
      return
    }
    const { error: err } = await supabase.from('ad_slots').update({
      enabled: !!s.enabled,
      snippet: s.snippet || '',
      width: Number(s.width),
      height: Number(s.height),
      updated_at: new Date().toISOString(),
    }).eq('slot', s.slot)
    if (err) setMsg('Could not save: ' + err.message)
    else { setMsg(`Saved "${s.label}". Visitors see the change within about a minute.`); await load() }
    setSavingSlot('')
  }

  const field = { padding: '8px 10px', borderRadius: '2px', background: 'var(--surface2)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', fontSize: '0.85rem', outline: 'none' }

  return (
    <div>
      <SectionTitle>Ads</SectionTitle>
      <Card style={{ marginBottom: '1.25rem', borderLeft: '3px solid #f5c518' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text)', lineHeight: 1.7, margin: 0 }}>
          Paste the banner code your ad network gives you into a slot, tick Enabled, save. Nothing shows until you do.
          Ads never appear before the age gate is passed, never for you (this browser is excluded), and not in the EU, UK or Switzerland until a cookie banner exists.
          Each ad runs inside a sandboxed frame, so the network's code can never touch xPengu's login or cookies.
        </p>
      </Card>

      <LoadError msg={error} />
      {msg && <p style={{ margin: '0 0 1rem', padding: '10px 14px', borderRadius: '2px', fontSize: '0.85rem', background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)' }}>{msg}</p>}
      {loading && <p style={{ color: 'var(--text2)' }}>Loading...</p>}

      <div style={{ display: 'grid', gap: '1rem' }}>
        {slots.map(s => (
          <Card key={s.slot} style={{ borderLeft: `3px solid ${s.enabled ? '#1baf7a' : 'var(--surface2)'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.75rem' }}>
              <div>
                <p style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)' }}>{s.label}</p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>{s.device === 'mobile' ? 'Phones only' : s.device === 'desktop' ? 'Computers and tablets only' : 'Everyone'}</p>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 700, color: s.enabled ? '#1baf7a' : 'var(--text2)' }}>
                <input type="checkbox" checked={!!s.enabled} onChange={e => edit(s.slot, { enabled: e.target.checked })} />
                {s.enabled ? 'Enabled' : 'Off'}
              </label>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>Size</span>
              <input type="number" value={s.width} onChange={e => edit(s.slot, { width: e.target.value })} style={{ ...field, width: '84px' }} aria-label="Width" />
              <span style={{ color: 'var(--text2)' }}>x</span>
              <input type="number" value={s.height} onChange={e => edit(s.slot, { height: e.target.value })} style={{ ...field, width: '84px' }} aria-label="Height" />
              <span style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>Match the zone size you made at the network (for example 728 x 90 or 300 x 250).</span>
            </div>
            <textarea value={s.snippet || ''} onChange={e => edit(s.slot, { snippet: e.target.value })} rows={4}
              placeholder="Paste the ad code here (the HTML and script tags from your ad network)"
              style={{ ...field, width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: '0.78rem', resize: 'vertical' }} aria-label="Ad code" />
            <div style={{ marginTop: '0.75rem' }}>
              <Btn variant="primary" onClick={() => save(s)} disabled={savingSlot === s.slot || !s._dirty}>{savingSlot === s.slot ? 'Saving...' : 'Save'}</Btn>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={15} /> },
  { id: 'queue', label: 'Video Queue', icon: <Video size={15} /> },
  { id: 'videos', label: 'Videos', icon: <Eye size={15} /> },
  { id: 'insights', label: 'Insights', icon: <TrendingUp size={15} /> },
  { id: 'ads', label: 'Ads', icon: <Megaphone size={15} /> },
  { id: 'reports', label: 'Reports', icon: <Flag size={15} /> },
  { id: 'users', label: 'Users', icon: <Users size={15} /> },
  { id: 'dmca', label: 'DMCA', icon: <FileText size={15} /> },
  { id: 'feedback', label: 'Feedback', icon: <MessageSquare size={15} /> },
]

export default function AdminPage() {
  const supabase = createClient()
  // this browser never sees ads, so you don't spoil stats or click your own ads
  useEffect(() => { try { localStorage.setItem('xp_no_ads', '1') } catch (e) {} }, [])
  const [tab, setTab] = useState('dashboard')
  const [stats, setStats] = useState({})
  const [statsLoading, setStatsLoading] = useState(true)
  const [unreadFeedback, setUnreadFeedback] = useState(0)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    fetchStats()
    fetchUnreadFeedback()
  }, [])

  const fetchStats = async () => {
    setStatsLoading(true)
    const { data } = await supabase.from('admin_stats').select('*').single()
    if (data) setStats(data)
    setStatsLoading(false)
  }

  const fetchUnreadFeedback = async () => {
    const { count } = await supabase
      .from('feedback')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'unread')
    setUnreadFeedback(count || 0)
  }

  if (!mounted) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '4rem' }}>

      {/* Header */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '1.25rem 1.5rem',
      }}>
        <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.25rem' }}>
            <Shield size={20} color="var(--accent)" />
            <h1 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em' }}>
              xPengu Admin
            </h1>
            {stats.pending_submissions > 0 && (
              <span style={{
                background: 'var(--accent-fill)', color: '#fff',
                fontSize: '0.7rem', fontWeight: 800,
                padding: '2px 8px', borderRadius: '2px',
              }}>
                {stats.pending_submissions} pending
              </span>
            )}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '7px 14px', borderRadius: '2px', border: 'none',
                  cursor: 'pointer', fontSize: '0.825rem', fontWeight: 600,
                  background: tab === t.id ? 'var(--accent-fill)' : 'transparent',
                  color: tab === t.id ? '#fff' : 'var(--text2)',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { if (tab !== t.id) e.currentTarget.style.background = 'var(--surface2)' }}
                onMouseLeave={e => { if (tab !== t.id) e.currentTarget.style.background = 'transparent' }}
              >
                {t.icon}
                {t.label}
                {t.id === 'queue' && stats.pending_submissions > 0 && (
                  <span style={{
                    background: '#ff9500', color: '#000',
                    fontSize: '0.65rem', fontWeight: 800,
                    padding: '1px 6px', borderRadius: '2px', marginLeft: '2px',
                  }}>
                    {stats.pending_submissions}
                  </span>
                )}
                {t.id === 'reports' && stats.open_reports > 0 && (
                  <span style={{
                    background: 'var(--accent-fill)', color: '#fff',
                    fontSize: '0.65rem', fontWeight: 800,
                    padding: '1px 6px', borderRadius: '2px', marginLeft: '2px',
                  }}>
                    {stats.open_reports}
                  </span>
                )}
                {t.id === 'feedback' && unreadFeedback > 0 && (
                  <span style={{
                    background: '#2a78d6', color: '#fff',
                    fontSize: '0.65rem', fontWeight: 800,
                    padding: '1px 6px', borderRadius: '2px', marginLeft: '2px',
                  }}>
                    {unreadFeedback}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {tab === 'dashboard' && <Dashboard stats={stats} loading={statsLoading} />}
        {tab === 'queue' && <VideoQueue supabase={supabase} />}
        {tab === 'videos' && <VideosPanel supabase={supabase} />}
        {tab === 'insights' && <InsightsPanel supabase={supabase} />}
        {tab === 'ads' && <AdsPanel supabase={supabase} />}
        {tab === 'reports' && <ReportsPanel supabase={supabase} />}
        {tab === 'users' && <UsersPanel supabase={supabase} />}
        {tab === 'dmca' && <DMCAPanel supabase={supabase} />}
        {tab === 'feedback' && <FeedbackPanel supabase={supabase} />}
      </div>
    </div>
  )
}
