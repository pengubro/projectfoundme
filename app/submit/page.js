'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import XPenguLogo from '@/components/xPenguLogo.js'
import { uploadToR2 } from '@/lib/r2-upload'
import { Upload, Video, FileText, Tag, Crown, CheckCircle, AlertCircle, X } from 'lucide-react'

// Names made by the xPengu encoder: video_1080p.mp4, video_720p.mp4, video_480p.mp4, video_preview.mp4
const qualityFromName = (name) => {
  const m = /_(\d{3,4})p\.(mp4|webm|mov)$/i.exec(name || '')
  return m ? parseInt(m[1], 10) : 0
}
const parseExtras = (files) => {
  const seen = new Set()
  const qualities = []
  let preview = null
  for (const f of files || []) {
    if (/_preview\.(mp4|webm)$/i.test(f.name)) { preview = f; continue }
    const h = qualityFromName(f.name)
    if (h && !seen.has(h)) { seen.add(h); qualities.push({ file: f, h }) }
  }
  return { qualities, preview }
}

// Shrinks a picture in the browser before it is uploaded: max 1280 px wide, WebP/JPEG.
// A multi-megabyte photo becomes a few dozen KB, so every page loads faster for everyone.
async function shrinkImage(file, maxW = 1280) {
  try {
    if (typeof createImageBitmap !== 'function') return file
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxW / bmp.width)
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
    const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q))
    let blob = await toBlob('image/webp', 0.82)
    let ext = 'webp'
    if (!blob || blob.type !== 'image/webp') { blob = await toBlob('image/jpeg', 0.85); ext = 'jpg' }
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.' + ext, { type: blob.type })
  } catch (e) {
    return file
  }
}

// Grab the frame the <video> is showing right now as a small WebP (JPEG if the browser can't)
async function frameToFile(videoEl, baseName, maxW = 1280) {
  try {
    if (!videoEl || !videoEl.videoWidth) return null
    const scale = Math.min(1, maxW / videoEl.videoWidth)
    const w = Math.max(1, Math.round(videoEl.videoWidth * scale))
    const h = Math.max(1, Math.round(videoEl.videoHeight * scale))
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d').drawImage(videoEl, 0, 0, w, h)
    const toBlob = (type, q) => new Promise((res) => c.toBlob(res, type, q))
    let blob = await toBlob('image/webp', 0.82)
    let ext = 'webp'
    if (!blob || blob.type !== 'image/webp') { blob = await toBlob('image/jpeg', 0.85); ext = 'jpg' }
    return blob ? new File([blob], (baseName || 'frame') + '-thumb.' + ext, { type: blob.type }) : null
  } catch (e) {
    return null
  }
}

const CAT_CACHE_KEY = 'xpengu_categories_v1'
const DRAFT_KEY = 'xpengu_upload_draft_v1'

function sortCats(list) {
  return list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)))
}

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    return await fetch(url, { signal: ctrl.signal, cache: 'no-store' })
  } finally {
    clearTimeout(t)
  }
}

// Tries the fast cached list, then the database directly, up to 3 rounds.
// Only ever returns a non-empty list, or null plus a reason.
async function fetchCategories(supabase) {
  let err = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetchWithTimeout('/api/feed?kind=categories', 8000)
      if (r.ok) {
        const j = await r.json()
        if (Array.isArray(j.categories) && j.categories.length) return { cats: j.categories, err: '' }
        err = 'the list came back empty'
      } else {
        err = 'server answered ' + r.status
      }
    } catch (e) {
      err = e && e.name === 'AbortError' ? 'the request timed out' : ((e && e.message) || 'network problem')
    }
    try {
      const { data, error } = await supabase.from('categories').select('id, name').order('name')
      if (error) err = error.message
      else if (data && data.length) return { cats: data, err: '' }
      else err = 'the categories table returned no rows'
    } catch (e) {
      err = (e && e.message) || 'network problem'
    }
    await new Promise((res) => setTimeout(res, 800 * (attempt + 1)))
  }
  return { cats: null, err }
}

export default function SubmitPage() {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef(null)
  const thumbInputRef = useRef(null)

  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [categories, setCategories] = useState([])
  const [catError, setCatError] = useState('')
  const [catLoading, setCatLoading] = useState(true)
  const [catTick, setCatTick] = useState(0)
  const [loading, setLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStage, setUploadStage] = useState('video')
  const [autoApproved, setAutoApproved] = useState(false)
  const [step, setStep] = useState('form') // 'form' | 'uploading' | 'success' | 'error'
  const [error, setError] = useState('')

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [thumbFile, setThumbFile] = useState(null)
  const [extraFiles, setExtraFiles] = useState([])
  const [videoHeight, setVideoHeight] = useState(0)
  const extraInputRef = useRef(null)
  const [videoPreview, setVideoPreview] = useState(null)
  const [thumbPreview, setThumbPreview] = useState(null)
  const [duration, setDuration] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [curationScore, setCurationScore] = useState(75)
  const [curationNote, setCurationNote] = useState('')
  const [sourceType, setSourceType] = useState('original')
  const scrubRef = useRef(null)
  const autoThumbDone = useRef(false)
  const [scrubPos, setScrubPos] = useState(0)
  const [frameBusy, setFrameBusy] = useState(false)
  const [sourceNotes, setSourceNotes] = useState('')
  const [attest, setAttest] = useState(false)

  // Auth check
  useEffect(() => {
    const init = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const user = session ? session.user : null
        if (!user) { router.push('/login'); return }
        setUser(user)
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        if (profile) setProfile(profile)
      } catch (e) {
        setError('Could not check your login. Reload the page.')
      }
    }
    init()
  }, [])

  // Categories load on their own, so a slow login check can never hide them.
  // The last good list is kept on this device and shown instantly next time.
  useEffect(() => {
    let alive = true
    let hadCache = false
    try {
      const saved = JSON.parse(localStorage.getItem(CAT_CACHE_KEY) || 'null')
      if (Array.isArray(saved) && saved.length) { setCategories(saved); hadCache = true }
    } catch (e) {}
    setCatLoading(true)
    ;(async () => {
      const { cats, err } = await fetchCategories(supabase)
      if (!alive) return
      if (cats) {
        const sorted = sortCats(cats)
        setCategories(sorted)
        setCatError('')
        try { localStorage.setItem(CAT_CACHE_KEY, JSON.stringify(sorted)) } catch (e) {}
      } else if (!hadCache) {
        setCatError(err || 'unknown problem')
      }
      setCatLoading(false)
    })()
    return () => { alive = false }
  }, [catTick])

  // Keep the form text and chosen category if the page reloads mid-way
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null')
      if (d) {
        if (d.title) setTitle(d.title)
        if (d.description) setDescription(d.description)
        if (d.categoryId) setCategoryId(d.categoryId)
      }
    } catch (e) {}
  }, [])
  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ title, description, categoryId })) } catch (e) {}
  }, [title, description, categoryId])

  const handleVideoSelect = (file) => {
    const okType = file && ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)
    if (!okType) {
      setError('Please use an MP4, WebM or MOV file. MKV and AVI will not play in browsers.')
      return
    }
    if (file.size > 2 * 1024 * 1024 * 1024) {
      setError('Video must be under 2GB.')
      return
    }
    setVideoFile(file)
    setError('')
    const url = URL.createObjectURL(file)
    setVideoPreview(url)
    // Get duration
    const vid = document.createElement('video')
    vid.src = url
    vid.onloadedmetadata = () => { setDuration(Math.round(vid.duration)); setVideoHeight(vid.videoHeight || 0) }
    autoThumbDone.current = false
    setScrubPos(0)
  }

  // Once the preview video can show a frame, grab one at 20% as the thumbnail
  // (unless the person already picked or uploaded one).
  const onScrubReady = (e) => {
    const v = e.currentTarget
    if (autoThumbDone.current || thumbFile || !v.duration) return
    autoThumbDone.current = true
    const t = Math.min(Math.max(v.duration * 0.2, 1), Math.max(v.duration - 1, 0))
    v.currentTime = t
    setScrubPos(t)
  }
  const onScrubSeeked = async (e) => {
    const v = e.currentTarget
    if (!autoThumbDone.current || thumbFile || frameBusy) return
    if (v.dataset.manual === '1') return // manual picks use the button
    const f = await frameToFile(v, (videoFile && videoFile.name.replace(/\.[^.]+$/, '')) || 'video')
    if (f && !thumbFile) { setThumbFile(f); setThumbPreview(URL.createObjectURL(f)) }
  }
  const useThisFrame = async () => {
    const v = scrubRef.current
    if (!v) return
    setFrameBusy(true)
    const f = await frameToFile(v, (videoFile && videoFile.name.replace(/\.[^.]+$/, '')) || 'video')
    if (f) { setThumbFile(f); setThumbPreview(URL.createObjectURL(f)); setError('') }
    else setError('Could not grab that frame. Try another spot or upload an image.')
    setFrameBusy(false)
  }

  const handleThumbSelect = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please select a valid image for the thumbnail.')
      return
    }
    const small = await shrinkImage(file)
    setThumbFile(small)
    setThumbPreview(URL.createObjectURL(small))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleVideoSelect(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!videoFile) { setError('Please select a video file.'); return }
    if (!title.trim()) { setError('Please enter a title.'); return }
    if (!categoryId) { setError('Please select a category.'); return }
    if (!attest) { setError('Please tick the age, consent and rights confirmation.'); return }

    // read the login fresh (the page may have been open a long time)
    const { data: { session: liveSession } } = await supabase.auth.getSession()
    const uid = (liveSession && liveSession.user && liveSession.user.id) || (user && user.id)
    if (!uid) { setError('Your login expired. Please sign in again, then try once more.'); return }

    setStep('uploading')
    setUploadStage('video')
    setUploadProgress(0)
    setLoading(true)

    try {
      // Everything that gets uploaded: main video, thumbnail, extra qualities, hover preview
      const mainH = qualityFromName(videoFile.name) || videoHeight || 0
      const extras = parseExtras(extraFiles)
      extras.qualities = extras.qualities.filter(q => q.h !== mainH)

      const jobs = [{ key: 'main', file: videoFile, folder: 'videos' }]
      if (thumbFile) jobs.push({ key: 'thumb', file: thumbFile, folder: 'thumbnails' })
      extras.qualities.forEach(q => jobs.push({ key: 'q' + q.h, file: q.file, folder: 'videos' }))
      if (extras.preview) jobs.push({ key: 'preview', file: extras.preview, folder: 'videos' })

      const totalBytes = jobs.reduce((sum, j) => sum + j.file.size, 0) || 1
      let doneBytes = 0
      const urls = {}
      for (const j of jobs) {
        setUploadStage(j.key === 'main' ? 'video' : j.key === 'thumb' ? 'thumb' : 'extra')
        urls[j.key] = await uploadToR2(j.file, j.folder, (p) =>
          setUploadProgress(Math.round(((doneBytes + p * j.file.size) / totalBytes) * 95))
        )
        doneBytes += j.file.size
      }
      const fileUrl = urls.main
      const thumbnailUrl = urls.thumb || ''

      const rends = []
      if (mainH) rends.push({ h: mainH, url: fileUrl })
      extras.qualities.forEach(q => rends.push({ h: q.h, url: urls['q' + q.h] }))
      rends.sort((x, y) => y.h - x.h)

      setUploadStage('saving')
      setUploadProgress(97)

      const isAdmin = !!profile?.is_admin
      const baseRow = {
        title: title.trim(),
        description: description.trim(),
        file_url: fileUrl,
        video_url: fileUrl,
        thumbnail_url: thumbnailUrl,
        duration_seconds: duration,
        category_id: categoryId,
        submitted_by: uid,
        is_premium_only: false,
        ...(rends.length > 1 ? { renditions: rends } : {}),
        ...(urls.preview ? { preview_url: urls.preview } : {}),
      }

      // Save as pending first (this always works), then promote to live if you're admin
      // Always insert as a plain pending row (the shape the database rules expect). Admin promotion happens right after.
      const row = { ...baseRow, status: 'pending', is_admin_curated: false }
      let ins
      for (let i = 0; i < 3; i++) {
        ins = await supabase.from('videos').insert(row)
        const m = ins.error && (ins.error.message.match(/'(\w+)' column/) || ins.error.message.match(/column \w+\.(\w+)/))
        // quality columns missing (SQL not run yet): save without them rather than fail
        if (m && (m[1] === 'renditions' || m[1] === 'preview_url')) { delete row[m[1]]; continue }
        break
      }
      const dbError = ins.error
      if (dbError && /row-level security/i.test(dbError.message)) {
        throw new Error('The database refused this upload (access rule on the videos table). Run check-2-policies.sql in Supabase and send the result to Claude.')
      }
      let approved = false

      if (!dbError && isAdmin) {
        const f = { status: 'approved', is_admin_curated: true, reviewed_at: new Date().toISOString(), curation_score: curationScore, curation_note: curationNote.trim() || null }
        for (let i = 0; i < 4; i++) {
          const { data: upd, error: upErr } = await supabase.from('videos').update(f)
            .eq('file_url', fileUrl).eq('submitted_by', uid).select('id')
          if (!upErr) { approved = (upd || []).length > 0; break }
          const m = upErr.message.match(/'(\w+)' column/) || upErr.message.match(/column \w+\.(\w+)/)
          if (m && m[1] in f && m[1] !== 'status') { delete f[m[1]]; continue }
          break
        }
      }
      setAutoApproved(approved)

      if (dbError) throw new Error(dbError.message)

      // private record of where this video came from and the consent confirmation
      try {
        await fetch('/api/video-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file_url: fileUrl, source_type: isAdmin ? sourceType : 'contributor', source_notes: sourceNotes.trim(), performers_verified: true }),
        })
      } catch (e) {}

      setUploadProgress(100)
      try { sessionStorage.removeItem(DRAFT_KEY) } catch (e) {}
      setStep('success')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  // Success screen
  if (step === 'success') {
    return (
      <div style={{
        minHeight: '100vh', background: 'var(--background)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '2rem',
      }}>
        <div style={{ textAlign: 'center', maxWidth: '480px' }}>
          <div style={{
            width: '80px', height: '80px', borderRadius: '2px',
            background: 'rgba(27,175,122,0.12)',
            border: '2px solid rgba(27,175,122,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.5rem',
          }}>
            <CheckCircle size={36} color="#1baf7a" />
          </div>
          <h1 style={{
            fontSize: '1.8rem', fontWeight: 900, color: 'var(--text)',
            marginBottom: '0.75rem', letterSpacing: '-0.02em',
          }}>
            {autoApproved ? 'Video is live' : 'Submitted for review'}
          </h1>
          <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: '0.75rem' }}>
            {autoApproved
              ? 'Published straight to The Vault.'
              : 'Your video is in the queue. We review every submission manually to make sure it meets the top 1% standard.'}
          </p>
          {!autoApproved && <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: '2rem', fontSize: '0.875rem' }}>
            You'll be notified once it's approved or if we need changes.
            Most reviews happen within 24-48 hours.
          </p>}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              onClick={() => { setStep('form'); setVideoFile(null); setThumbFile(null); setTitle(''); setDescription(''); setCategoryId(''); setVideoPreview(null); setThumbPreview(null) }}
              style={{
                padding: '0.875rem 1.5rem', borderRadius: '2px',
                background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.08)',
                color: 'var(--text)', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
              }}
            >
              Submit Another
            </button>
            <button
              onClick={() => router.push('/')}
              style={{
                padding: '0.875rem 1.5rem', borderRadius: '2px',
                background: 'var(--accent-fill)',
                border: 'none', color: '#fff', fontWeight: 700,
                cursor: 'pointer', fontSize: '0.9rem',
                boxShadow: 'none',
              }}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '4rem' }}>

      {/* Header */}
      <div style={{
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '2rem 1.5rem 1.5rem',
        background: 'var(--surface)',
      }}>
        <div style={{ maxWidth: '780px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <Upload size={18} color="var(--accent)" />
            <h1 style={{
              fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)',
              letterSpacing: '-0.02em',
            }}>
              Submit a Video
            </h1>
          </div>
          <p style={{ color: 'var(--text2)', fontSize: '0.875rem', lineHeight: 1.6 }}>
            Think it's top 1%? Prove it. Every submission is reviewed by us
            before going live.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '780px', margin: '0 auto', padding: '2rem 1.5rem' }}>

        {/* Uploading state */}
        {step === 'uploading' && (
          <div style={{
            padding: '3rem', borderRadius: '2px',
            background: 'var(--surface)',
            border: '1px solid rgba(255,255,255,0.06)',
            textAlign: 'center', marginBottom: '2rem',
          }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--text2)',
                textTransform: 'uppercase', letterSpacing: '0.1em',
                marginBottom: '0.75rem',
              }}>
                Uploading... {uploadProgress}%
              </div>
              <div style={{
                height: '6px', background: 'var(--surface2)',
                borderRadius: '2px', overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%', width: `${uploadProgress}%`,
                  background: 'var(--accent-fill)',
                  borderRadius: '2px',
                  transition: 'width 0.4s ease',
                }} />
              </div>
            </div>
            <p style={{ color: 'var(--text2)', fontSize: '0.875rem' }}>
              {uploadStage === 'video' ? 'Uploading video to secure storage...' :
               uploadStage === 'thumb' ? 'Uploading thumbnail...' :
               uploadStage === 'extra' ? 'Uploading extra qualities...' :
               'Saving...'}
            </p>
          </div>
        )}

        {/* Error state */}
        {(step === 'error' || error) && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
            padding: '1rem 1.25rem', borderRadius: '2px', marginBottom: '1.5rem',
            background: 'rgba(255,61,61,0.08)',
            border: '1px solid rgba(255,61,61,0.25)',
          }}>
            <AlertCircle size={18} color="#ff6b6b" style={{ flexShrink: 0, marginTop: '1px' }} />
            <div style={{ flex: 1 }}>
              <p style={{ color: '#ff6b6b', fontSize: '0.875rem', fontWeight: 600 }}>{error}</p>
            </div>
            <button aria-label="Dismiss error" onClick={() => { setError(''); setStep('form') }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff6b6b' }}>
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Video upload zone */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Video File *
            </label>

            {!videoFile ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                style={{
                  border: `2px dashed ${dragOver ? 'var(--accent)' : 'rgba(255,255,255,0.12)'}`,
                  borderRadius: '2px',
                  padding: '3rem 2rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: dragOver ? 'rgba(255,61,61,0.04)' : 'var(--surface)',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,61,61,0.4)'}
                onMouseLeave={e => { if (!dragOver) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)' }}
              >
                <Video size={36} color="var(--accent)" style={{ marginBottom: '1rem', opacity: 0.7 }} />
                <p style={{ color: 'var(--text)', fontWeight: 700, marginBottom: '0.4rem' }}>
                  Drop your video here or click to browse
                </p>
                <p style={{ color: 'var(--text2)', fontSize: '0.825rem' }}>
                  MP4 (best), WebM or MOV, max 2GB
                </p>
              </div>
            ) : (
              <div style={{
                padding: '1rem 1.25rem', borderRadius: '2px',
                background: 'var(--surface)',
                border: '1px solid rgba(27,175,122,0.3)',
                display: 'flex', alignItems: 'center', gap: '0.75rem',
              }}>
                <CheckCircle size={20} color="#1baf7a" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    color: 'var(--text)', fontWeight: 600, fontSize: '0.875rem',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {videoFile.name}
                  </p>
                  <p style={{ color: 'var(--text2)', fontSize: '0.75rem' }}>
                    {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                    {duration > 0 && ` • ${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`}
                  </p>
                </div>
                <button type="button" aria-label="Remove selected video" onClick={() => { setVideoFile(null); setVideoPreview(null) }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}>
                  <X size={16} />
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              style={{ display: 'none' }}
              onChange={e => handleVideoSelect(e.target.files[0])}
            />
          </div>

          {/* Thumbnail upload */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Thumbnail <span style={{ color: 'var(--text2)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(picked from your video, or upload your own)</span>
            </label>

            {videoPreview && (
              <div style={{ marginBottom: '1rem' }}>
                <video
                  ref={scrubRef}
                  src={videoPreview}
                  muted
                  playsInline
                  preload="auto"
                  onLoadedData={onScrubReady}
                  onSeeked={onScrubSeeked}
                  style={{ width: '100%', maxWidth: '420px', aspectRatio: '16/9', background: '#000', display: 'block', borderRadius: '2px' }}
                />
                <input
                  type="range" min="0" max={Math.max(1, duration || 1)} step="0.1" value={scrubPos}
                  aria-label="Pick a frame from your video"
                  onChange={e => { const t = Number(e.target.value); setScrubPos(t); if (scrubRef.current) { scrubRef.current.dataset.manual = '1'; scrubRef.current.currentTime = t } }}
                  style={{ width: '100%', maxWidth: '420px', marginTop: '8px', accentColor: 'var(--accent)' }}
                />
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '6px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={useThisFrame} disabled={frameBusy}
                    style={{ padding: '8px 14px', background: 'var(--accent-fill)', color: '#fff', border: 'none', borderRadius: '2px', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}>
                    {frameBusy ? 'Saving...' : 'Use this frame'}
                  </button>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
                    Slide to the moment you like, then press the button. A frame is picked for you automatically if you do nothing.
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              {thumbPreview && (
                <div style={{
                  width: '160px', flexShrink: 0, aspectRatio: '16/9',
                  borderRadius: '2px', overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}>
                  <img src={thumbPreview} alt="thumbnail"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                style={{
                  flex: 1, padding: '0.875rem', borderRadius: '2px',
                  border: '1px dashed rgba(255,255,255,0.12)',
                  background: 'var(--surface)', cursor: 'pointer',
                  color: 'var(--text2)', fontSize: '0.875rem', fontWeight: 600,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,61,61,0.4)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'}
              >
                <Upload size={15} />
                {thumbPreview ? 'Upload a different image' : 'Or upload your own image'}
              </button>
            </div>
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={e => handleThumbSelect(e.target.files[0])}
            />
          </div>

          {/* Extra qualities + hover preview (optional) */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Extra qualities + hover preview (optional)
            </label>
            <button
              type="button"
              onClick={() => extraInputRef.current?.click()}
              style={{
                width: '100%', padding: '0.875rem', borderRadius: '2px',
                border: '1px dashed rgba(255,255,255,0.12)',
                background: 'var(--surface)', cursor: 'pointer',
                color: 'var(--text2)', fontSize: '0.875rem', fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              <Upload size={15} />
              {extraFiles.length ? `${extraFiles.length} file(s) selected` : 'Add the encoded files (name_480p.mp4, name_preview.mp4, ...)'}
            </button>
            {extraFiles.length > 0 && (() => {
              const ex = parseExtras(extraFiles)
              return (
                <p style={{ fontSize: '0.78rem', color: 'var(--text2)', marginTop: '0.5rem' }}>
                  Found: {ex.qualities.length ? ex.qualities.map(q => q.h + 'p').join(', ') : 'no extra qualities'}{ex.preview ? ' and a hover preview' : ''}
                </p>
              )
            })()}
            <input
              ref={extraInputRef}
              type="file"
              multiple
              accept="video/mp4,video/webm"
              style={{ display: 'none' }}
              onChange={e => setExtraFiles(Array.from(e.target.files || []))}
            />
          </div>

          {/* Title */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              maxLength={120}
              placeholder="Give it a title that earns its place in the top 1%"
              style={{
                width: '100%', padding: '0.875rem 1rem',
                background: 'var(--surface)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '2px', color: 'var(--text)',
                fontSize: '0.95rem', outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
            />
            <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.3rem', textAlign: 'right' }}>
              {title.length}/120
            </p>
          </div>

          {/* Description */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Description <span style={{ color: 'var(--text2)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Why does this deserve to be in the vault?"
              style={{
                width: '100%', padding: '0.875rem 1rem',
                background: 'var(--surface)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '2px', color: 'var(--text)',
                fontSize: '0.95rem', outline: 'none', resize: 'vertical',
                fontFamily: 'inherit', transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
            />
          </div>

          {/* Category */}
          <div>
            <label style={{
              display: 'block', fontSize: '0.8rem', fontWeight: 700,
              color: 'var(--text2)', marginBottom: '0.6rem',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Category *
            </label>
            <select
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
              required
              style={{
                width: '100%', padding: '0.875rem 1rem',
                background: 'var(--surface)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '2px', color: categoryId ? 'var(--text)' : 'var(--text2)',
                fontSize: '0.95rem', outline: 'none', cursor: 'pointer',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
            >
              <option value="">{catLoading && categories.length === 0 ? 'Loading categories…' : 'Select a category'}</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
              {catError && categories.length === 0 && (
                <p style={{ color: '#ff6b6b', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                  Could not load categories ({catError}).{' '}
                  <button
                    type="button"
                    onClick={() => { setCatError(''); setCatTick(t => t + 1) }}
                    style={{ background: 'none', border: 'none', color: '#fff', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.8rem', padding: 0 }}
                  >
                    Try again
                  </button>
                </p>
              )}
          </div>

          {/* Curation score (admin only) */}
          {profile?.is_admin && (
            <div>
              <label style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                fontSize: '0.8rem', fontWeight: 700,
                color: 'var(--text2)', marginBottom: '0.6rem',
                textTransform: 'uppercase', letterSpacing: '0.08em',
              }}>
                <span>Curation score</span>
                <span style={{ color: curationScore >= 80 ? '#1baf7a' : curationScore >= 60 ? '#ff9500' : '#ff6b6b', fontWeight: 800 }}>
                  {curationScore}/100
                </span>
              </label>
              <input
                type="range" min="0" max="100" step="1"
                value={curationScore}
                onChange={e => setCurationScore(Number(e.target.value))}
                aria-label="Curation score"
                style={{ width: '100%', accentColor: curationScore >= 80 ? '#1baf7a' : curationScore >= 60 ? '#ff9500' : '#ff6b6b' }}
              />
              <div style={{ height: '0.9rem' }} />
              <textarea
                value={curationNote}
                onChange={e => setCurationNote(e.target.value)}
                maxLength={200}
                rows={2}
                placeholder="Curator note (shown on Tonight's Pick and the video page). Optional."
                style={{
                  width: '100%', padding: '0.875rem 1rem', resize: 'vertical',
                  background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '2px', color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                }}
              />
            </div>
          )}

          {/* Source and consent record (private, saved for every video) */}
          <div style={{ border: '1px solid var(--surface2)', borderRadius: '2px', padding: '1rem 1.1rem', background: 'var(--surface)' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>
              Where did this video come from?
            </p>
            {profile?.is_admin && (
              <select value={sourceType} onChange={e => setSourceType(e.target.value)} aria-label="Source"
                style={{ width: '100%', padding: '0.7rem 0.9rem', marginBottom: '0.6rem', background: 'var(--surface2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '2px', color: 'var(--text)', fontSize: '0.9rem' }}>
                <option value="original">I made it or own it</option>
                <option value="licensed">Licensed from a producer or studio</option>
                <option value="contributor">Sent in by a contributor</option>
                <option value="other">Other</option>
              </select>
            )}
            <textarea value={sourceNotes} onChange={e => setSourceNotes(e.target.value)} maxLength={500} rows={2}
              placeholder={profile?.is_admin ? 'Who it is from and any contract or reference. Private, only admins see it.' : 'Where did you get it? Private, only the admin sees this. Optional.'}
              aria-label="Source notes"
              style={{ width: '100%', padding: '0.7rem 0.9rem', background: 'var(--surface2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '2px', color: 'var(--text)', fontSize: '0.88rem', resize: 'vertical', outline: 'none' }} />
            <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginTop: '0.8rem', fontSize: '0.85rem', lineHeight: 1.55, color: 'var(--text)' }}>
              <input type="checkbox" checked={attest} onChange={e => setAttest(e.target.checked)} style={{ marginTop: '4px' }} />
              <span>I confirm that everyone in this video is 18 or older and agreed to be filmed and shared, and that I have the right to publish it.</span>
            </label>
          </div>

          {/* Rules reminder */}
          <div style={{
            padding: '1rem 1.25rem', borderRadius: '2px',
            background: 'rgba(255,61,61,0.05)',
            border: '1px solid rgba(255,61,61,0.15)',
          }}>
            <p style={{
              fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)',
              marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em',
            }}>
              Submission rules
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {[
                'All performers must be 18+ and content must be fully consensual',
                'No content that has been leaked or shared without consent',
                'No illegal content of any kind',
                'Submitting does not guarantee approval. The quality standard is brutal',
              ].map((rule, i) => (
                <li key={i} style={{
                  fontSize: '0.825rem', color: 'var(--text2)',
                  display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
                }}>
                  <span style={{ color: 'var(--accent)', marginTop: '1px', flexShrink: 0 }}>•</span>
                  {rule}
                </li>
              ))}
            </ul>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading || step === 'uploading'}
            style={{
              width: '100%', padding: '1rem',
              background: loading ? 'rgba(255,61,61,0.4)' : 'var(--accent-fill)',
              border: 'none', borderRadius: '2px',
              color: '#fff', fontSize: '1rem', fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: 'none',
              transition: 'all 0.2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem',
            }}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Upload size={18} />
            {loading ? 'Uploading...' : 'Submit for Review'}
          </button>
        </form>
      </div>
    </div>
  )
}
