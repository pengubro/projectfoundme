'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { uploadToR2 } from '@/lib/r2-upload'

// Admin only. Drop many encoded videos in, get a thumbnail captured from each
// one automatically, check the titles, press one button, walk away.

const MAX_THUMB_W = 1280

function cleanTitle(filename) {
  let t = filename.replace(/\.[^.]+$/, '').replace(/[_\-.]+/g, ' ')
  t = t.replace(/\b(best|final|watermark(ed)?|encoded?)\b/gi, ' ')
  t = t.replace(/\b(2160|1440|1080|720|480|360)p?\b/gi, ' ')
  t = t.replace(/\s+/g, ' ').trim()
  if (!t) t = 'Untitled'
  return t.charAt(0).toUpperCase() + t.slice(1)
}

// Grab a frame from the video itself and shrink it to a small WebP
function captureThumb(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    let done = false
    const finish = (out) => { if (done) return; done = true; URL.revokeObjectURL(url); resolve(out) }
    const timer = setTimeout(() => finish({ duration: 0, thumb: null }), 20000)
    v.muted = true
    v.preload = 'metadata'
    v.playsInline = true
    v.onerror = () => { clearTimeout(timer); finish({ duration: 0, thumb: null }) }
    v.onloadedmetadata = () => {
      const duration = Math.round(v.duration || 0)
      v.currentTime = Math.min(Math.max(duration * 0.2, 1), Math.max(duration - 1, 0))
    }
    v.onseeked = async () => {
      clearTimeout(timer)
      try {
        const scale = Math.min(1, MAX_THUMB_W / v.videoWidth)
        const w = Math.max(1, Math.round(v.videoWidth * scale))
        const h = Math.max(1, Math.round(v.videoHeight * scale))
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        c.getContext('2d').drawImage(v, 0, 0, w, h)
        const toBlob = (type, q) => new Promise((res) => c.toBlob(res, type, q))
        let blob = await toBlob('image/webp', 0.82)
        let ext = 'webp'
        if (!blob || blob.type !== 'image/webp') { blob = await toBlob('image/jpeg', 0.85); ext = 'jpg' }
        const thumb = blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '-thumb.' + ext, { type: blob.type }) : null
        finish({ duration: Math.round(v.duration || 0), thumb })
      } catch (e) {
        finish({ duration: Math.round(v.duration || 0), thumb: null })
      }
    }
    v.src = url
  })
}

export default function BatchUploadPage() {
  const supabase = createClient()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState('')
  const [score, setScore] = useState(75)
  const [premium, setPremium] = useState(false)
  const [sourceType, setSourceType] = useState('original')
  const [sourceNotes, setSourceNotes] = useState('')
  const [attest, setAttest] = useState(false)
  const [items, setItems] = useState([])
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const stopRef = useRef(false)

  useEffect(() => {
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      setUser(session.user)
      const { data: p } = await supabase.from('profiles').select('is_admin').eq('id', session.user.id).single()
      if (!p || !p.is_admin) { router.push('/submit'); return }
      const { data: c } = await supabase.from('categories').select('id, name').order('name')
      setCategories(c || [])
      setReady(true)
    })()
  }, [])

  const patch = (id, changes) => setItems(list => list.map(it => (it.id === id ? { ...it, ...changes } : it)))

  const addFiles = async (fileList) => {
    const files = [...fileList].filter(f => f.type.startsWith('video/'))
    if (files.length === 0) { setMessage('No video files in that selection.'); return }
    setMessage('')
    const fresh = files.map((file, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      file, title: cleanTitle(file.name), duration: 0, thumb: null, thumbPreview: '',
      status: 'preparing', progress: 0, error: '',
    }))
    setItems(list => [...list, ...fresh])
    // capture thumbnails one at a time so the browser stays smooth
    for (const it of fresh) {
      const { duration, thumb } = await captureThumb(it.file)
      patch(it.id, { duration, thumb, thumbPreview: thumb ? URL.createObjectURL(thumb) : '', status: 'queued' })
    }
  }

  const uploadOne = async (it) => {
    try {
      patch(it.id, { status: 'uploading', progress: 0, error: '' })
      const { data: { session: live } } = await supabase.auth.getSession()
      const uid = (live && live.user && live.user.id) || (user && user.id)
      if (!uid) throw new Error('Your login expired. Sign in again and retry.')
      const total = it.file.size + (it.thumb ? it.thumb.size : 0)
      let done = 0
      let thumbUrl = ''
      if (it.thumb) {
        thumbUrl = await uploadToR2(it.thumb, 'thumbnails', () => {})
        done += it.thumb.size
      }
      const fileUrl = await uploadToR2(it.file, 'videos', (p) => {
        patch(it.id, { progress: Math.round(((done + p * it.file.size) / total) * 98) })
      })

      patch(it.id, { status: 'saving', progress: 99 })
      const row = {
        title: it.title.trim() || 'Untitled',
        description: '',
        file_url: fileUrl,
        video_url: fileUrl,
        thumbnail_url: thumbUrl,
        duration_seconds: it.duration || null,
        category_id: categoryId,
        submitted_by: uid,
        is_premium_only: premium,
        status: 'pending',
        is_admin_curated: false,
      }
      const ins = await supabase.from('videos').insert(row)
      if (ins.error) throw new Error(ins.error.message)

      const f = { status: 'approved', is_admin_curated: true, reviewed_at: new Date().toISOString(), curation_score: score }
      let approved = false
      for (let i = 0; i < 3; i++) {
        const { data: upd, error: upErr } = await supabase.from('videos').update(f)
          .eq('file_url', fileUrl).eq('submitted_by', uid).select('id')
        if (!upErr) { approved = (upd || []).length > 0; if (approved) patch(it.id, { videoId: upd[0].id }); break }
        const m = upErr.message.match(/'(\w+)' column/) || upErr.message.match(/column \w+\.(\w+)/)
        if (m && m[1] in f && m[1] !== 'status') { delete f[m[1]]; continue }
        break
      }
      try {
        await fetch('/api/video-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file_url: fileUrl, source_type: sourceType, source_notes: sourceNotes.trim(), performers_verified: true }),
        })
      } catch (e) {}
      patch(it.id, { status: approved ? 'done' : 'pending', progress: 100 })
    } catch (err) {
      patch(it.id, { status: 'error', error: err.message || 'Upload failed.' })
    }
  }

  const start = async () => {
    if (!categoryId) { setMessage('Pick a category first.'); return }
    if (!attest) { setMessage('Tick the age, consent and rights confirmation first.'); return }
    setMessage('')
    stopRef.current = false
    setRunning(true)
    const todo = items.filter(it => it.status === 'queued' || it.status === 'error')
    for (const it of todo) {
      if (stopRef.current) break
      await uploadOne(it)
    }
    setRunning(false)
  }

  if (!ready) return <main style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', color: 'var(--text2)' }}>Loading...</main>

  const counts = {
    queued: items.filter(i => i.status === 'queued').length,
    done: items.filter(i => i.status === 'done').length,
    error: items.filter(i => i.status === 'error').length,
    waiting: items.filter(i => i.status === 'preparing').length,
  }
  const field = { padding: '9px 12px', borderRadius: '2px', background: 'var(--surface2)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', fontSize: '0.875rem', outline: 'none' }
  const label = { display: 'block', fontSize: '0.72rem', fontWeight: 800, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }
  const scoreCol = score >= 80 ? '#1baf7a' : score >= 60 ? '#ff9500' : '#ff6b6b'
  const fmtDur = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '-')
  const fmtSize = (b) => (b > 1e9 ? (b / 1e9).toFixed(2) + ' GB' : (b / 1e6).toFixed(0) + ' MB')

  return (
    <main style={{ background: 'var(--background)', minHeight: '100vh', paddingBottom: '5rem' }}>
      <div className="max-w-7xl mx-auto px-4" style={{ paddingTop: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '1.25rem' }}>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--text)' }}>Batch upload</h1>
          <Link href="/submit" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>One video at a time</Link>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--surface2)', borderRadius: '2px', padding: '1.25rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <span style={label}>Category for all</span>
              <select value={categoryId} onChange={e => setCategoryId(e.target.value)} style={{ ...field, width: '100%' }}>
                <option value="">Select a category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <span style={label}>Curation score for all <span style={{ color: scoreCol, marginLeft: '6px' }}>{score}/100</span></span>
              <input type="range" min="0" max="100" value={score} onChange={e => setScore(Number(e.target.value))} aria-label="Curation score" style={{ width: '100%', accentColor: scoreCol }} />
              <span style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>Fine-tune each one later in Admin, Videos.</span>
            </div>
            <div>
              <span style={label}>Access</span>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: 'var(--text)', padding: '9px 0' }}>
                <input type="checkbox" checked={premium} onChange={e => setPremium(e.target.checked)} /> Premium only
              </label>
            </div>
          </div>

          <div style={{ marginTop: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <span style={label}>Source of this batch</span>
              <select value={sourceType} onChange={e => setSourceType(e.target.value)} style={{ ...field, width: '100%' }}>
                <option value="original">I made it or own it</option>
                <option value="licensed">Licensed from a producer or studio</option>
                <option value="contributor">Sent in by a contributor</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <span style={label}>Notes (private): who, contract or reference</span>
              <input value={sourceNotes} onChange={e => setSourceNotes(e.target.value)} maxLength={500} style={{ ...field, width: '100%' }} />
            </div>
          </div>
          <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginTop: '1rem', fontSize: '0.85rem', lineHeight: 1.55, color: 'var(--text)' }}>
            <input type="checkbox" checked={attest} onChange={e => setAttest(e.target.checked)} style={{ marginTop: '4px' }} />
            <span>I confirm that everyone in these videos is 18 or older and agreed to be filmed and shared, and that I have the right to publish them. This is saved privately for every video.</span>
          </label>

          <label style={{
            display: 'block', marginTop: '1.25rem', padding: '1.75rem', textAlign: 'center', cursor: 'pointer',
            border: '2px dashed var(--surface2)', borderRadius: '2px', color: 'var(--text2)', fontSize: '0.9rem',
          }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
            <input type="file" multiple accept="video/*" style={{ display: 'none' }} onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
            <strong style={{ color: 'var(--text)' }}>Drop videos here</strong> or click to choose several at once.
            <br />Use the <code>-best.mp4</code> files from encode-best.bat.
          </label>
        </div>

        {message && <p style={{ padding: '10px 14px', marginBottom: '1rem', background: 'var(--surface)', border: '1px solid var(--surface2)', color: 'var(--text)', fontSize: '0.875rem' }}>{message}</p>}

        {items.length > 0 && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text2)' }}>
                {items.length} files · {counts.done} done · {counts.queued} waiting{counts.waiting ? ` · ${counts.waiting} preparing` : ''}{counts.error ? ` · ${counts.error} failed` : ''}
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                {running ? (
                  <button onClick={() => { stopRef.current = true }} style={{ ...field, cursor: 'pointer', fontWeight: 700 }}>Stop after this one</button>
                ) : (
                  <button onClick={start} disabled={counts.queued + counts.error === 0 || counts.waiting > 0}
                    style={{ padding: '10px 20px', background: 'var(--accent-fill)', color: '#fff', border: 'none', borderRadius: '2px', fontWeight: 800, cursor: 'pointer', opacity: counts.queued + counts.error === 0 || counts.waiting > 0 ? 0.5 : 1 }}>
                    {counts.error ? 'Retry failed and start' : `Upload ${counts.queued} video${counts.queued === 1 ? '' : 's'}`}
                  </button>
                )}
              </div>
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--surface2)', borderRadius: '2px' }}>
              {items.map((it, i) => (
                <div key={it.id} style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '10px 14px', flexWrap: 'wrap', borderTop: i === 0 ? 'none' : '1px solid var(--surface2)' }}>
                  <div style={{ width: '112px', height: '63px', background: 'var(--surface2)', flexShrink: 0, overflow: 'hidden' }}>
                    {it.thumbPreview && <img src={it.thumbPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                    <input value={it.title} onChange={e => patch(it.id, { title: e.target.value })} maxLength={150}
                      disabled={it.status === 'uploading' || it.status === 'saving' || it.status === 'done'}
                      aria-label="Title" style={{ ...field, width: '100%', fontWeight: 700 }} />
                    <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '4px' }}>
                      {it.file.name} · {fmtSize(it.file.size)} · {fmtDur(it.duration)}{!it.thumb && it.status !== 'preparing' ? ' · no thumbnail captured' : ''}
                    </p>
                  </div>
                  <div style={{ width: '170px', fontSize: '0.8rem', textAlign: 'right' }}>
                    {it.status === 'preparing' && <span style={{ color: 'var(--text2)' }}>Preparing...</span>}
                    {it.status === 'queued' && <span style={{ color: 'var(--text2)' }}>Ready</span>}
                    {(it.status === 'uploading' || it.status === 'saving') && (
                      <div>
                        <div style={{ height: '4px', background: 'var(--surface2)' }}><div style={{ width: `${it.progress}%`, height: '100%', background: 'var(--accent)' }} /></div>
                        <span style={{ color: 'var(--text2)' }}>{it.status === 'saving' ? 'Saving...' : `${it.progress}%`}</span>
                      </div>
                    )}
                    {it.status === 'done' && <span style={{ color: '#1baf7a', fontWeight: 700 }}>Live {it.videoId && <Link href={`/video/${it.videoId}`} style={{ color: 'var(--accent)', marginLeft: '6px' }}>view</Link>}</span>}
                    {it.status === 'pending' && <span style={{ color: '#ff9500', fontWeight: 700 }}>Saved, not live (check Admin)</span>}
                    {it.status === 'error' && <span style={{ color: '#ff6b6b' }} title={it.error}>Failed: {it.error.slice(0, 60)}</span>}
                  </div>
                  <button onClick={() => setItems(list => list.filter(x => x.id !== it.id))}
                    disabled={it.status === 'uploading' || it.status === 'saving'}
                    aria-label={`Remove ${it.title}`}
                    style={{ ...field, cursor: 'pointer', padding: '6px 10px' }}>Remove</button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
