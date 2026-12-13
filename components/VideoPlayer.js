'use client'
import { useEffect, useRef, useState } from 'react'
import 'plyr/dist/plyr.css'

export default function VideoPlayer({ src, sources, title, poster, onPlay, onProgress, startAt, theater: theaterProp, onToggleTheater }) {
  // Latest values for callbacks that live inside the player
  const onProgressRef = useRef(onProgress)
  const startAtRef = useRef(startAt)
  const resumedRef = useRef(false)
  const applyResumeRef = useRef(null)
  onProgressRef.current = onProgress
  startAtRef.current = startAt
  // sources = [{ h: 1080, url }, { h: 720, url }, ...]. With two or more, the player shows a quality menu.
  const sizes = (sources || []).map(s => s.h)
  const hasQuality = sizes.length > 1
  const containerRef = useRef(null)
  const playerRef = useRef(null)
  const [theaterLocal, setTheaterLocal] = useState(false)
  const theater = theaterProp !== undefined ? theaterProp : theaterLocal
  const toggleTheater = onToggleTheater || (() => setTheaterLocal(t => !t))
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let player = null
    let onHide = null

    const initPlyr = async () => {
      const Plyr = (await import('plyr')).default

      if (!containerRef.current) return

      const video = containerRef.current.querySelector('video')
      if (!video) return

      player = new Plyr(video, {
        controls: [
          'play-large',
          'play',
          'rewind',
          'fast-forward',
          'progress',
          'current-time',
          'duration',
          'mute',
          'volume',
          'captions',
          'settings',
          'pip',
          'fullscreen',
        ],
        settings: hasQuality ? ['quality', 'speed'] : ['speed'],
        ...(hasQuality ? { quality: { default: Math.max(...sizes), options: sizes } } : {}),
        volume: 1,
        muted: false,
        speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
        keyboard: { focused: true, global: true },
        tooltips: { controls: true, seek: true },
        autoplay: false,
        resetOnEnd: false,
        invertTime: false,
        toggleInvert: true,
      })

      playerRef.current = player

      // Resume where the viewer stopped (signed-in viewers only), unless the link has its own timestamp
      applyResumeRef.current = () => {
        const p = playerRef.current
        const s = startAtRef.current
        if (!p || resumedRef.current || !s) return
        if (!p.duration) return
        resumedRef.current = true
        if (new URLSearchParams(window.location.search).get('t')) return
        if (s > 5 && s < p.duration - 15) p.currentTime = s
      }
      player.on('loadedmetadata', () => applyResumeRef.current && applyResumeRef.current())

      // Tell the page how far along the viewer is: every 30 seconds, on pause, on end, and when leaving
      let lastSent = 0
      const sendProgress = (ended = false) => {
        const p = playerRef.current
        if (!p || !onProgressRef.current) return
        const seconds = p.currentTime || 0
        if (seconds < 3 && !ended) return
        onProgressRef.current({ seconds, duration: p.duration || 0, ended })
      }
      player.on('timeupdate', () => {
        const now = Date.now()
        if (now - lastSent > 30000) { lastSent = now; sendProgress() }
      })
      player.on('pause', () => sendProgress())
      player.on('ended', () => sendProgress(true))
      onHide = () => { if (document.visibilityState === 'hidden') sendProgress() }
      document.addEventListener('visibilitychange', onHide)

      // Fire view count increment on actual play
      player.on('play', () => {
        if (onPlay) onPlay()
      })

      // Sync timestamp to URL
      player.on('timeupdate', () => {
        const t = Math.floor(player.currentTime)
        if (t > 0) {
          const url = new URL(window.location.href)
          url.searchParams.set('t', t)
          window.history.replaceState({}, '', url)
        }
      })

      // Seek to timestamp if present in URL
      player.on('ready', () => {
        setLoaded(true)
        const params = new URLSearchParams(window.location.search)
        const t = parseInt(params.get('t'))
        if (t && !isNaN(t)) {
          player.currentTime = t
        }
      })
    }

    initPlyr()

    return () => {
      if (onHide) document.removeEventListener('visibilitychange', onHide)
      if (playerRef.current) {
        try { if (onProgressRef.current && playerRef.current.currentTime > 3) onProgressRef.current({ seconds: playerRef.current.currentTime, duration: playerRef.current.duration || 0, ended: false }) } catch (e) {}
        playerRef.current.destroy()
        playerRef.current = null
      }
    }
  }, [src, hasQuality])

  useEffect(() => { if (applyResumeRef.current) applyResumeRef.current() }, [startAt])

  return (
    <div style={{ position: 'relative' }}>
      {/* Theater mode toggle */}
      <div style={{
        display: 'flex', justifyContent: 'flex-end',
        marginBottom: '0.5rem',
      }}>
        <button
          onClick={toggleTheater}
          style={{
            background: 'var(--surface2)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '8px',
            padding: '0.4rem 0.85rem',
            color: 'var(--text2)',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            transition: 'all 0.2s',
            letterSpacing: '0.04em',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--text)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text2)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)' }}
        >
          {theater ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
              Exit Theater
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
              Theater Mode
            </>
          )}
        </button>
      </div>

      {/* Player wrapper */}
      <div
        ref={containerRef}
        className="xpengu-player"
        style={{
          borderRadius: theater ? '0' : '16px',
          overflow: 'hidden',
          background: '#000',
          boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
          transition: 'border-radius 0.3s ease',
        }}
      >
        <video
          playsInline
          preload="metadata"
          poster={poster || ''}
          style={{ width: '100%', display: 'block' }}
        >
          {hasQuality
            ? sources.map(s => <source key={s.h} src={s.url} size={s.h} />)
            : <source src={src} />}
          Your browser does not support HTML5 video.
        </video>
      </div>

      {/* Plyr CSS */}
      <style>{`
        .xpengu-player .plyr {
          --plyr-color-main: #ff3d3d;
          --plyr-video-background: #000;
          --plyr-range-fill-background: #ff3d3d;
          --plyr-video-controls-background: linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.85));
          --plyr-control-radius: 8px;
          --plyr-font-family: 'Inter', sans-serif;
          border-radius: inherit;
        }

        /* Keep tall or square videos inside the screen instead of running off it */
        .xpengu-player .plyr video {
          max-height: ${theater ? '88vh' : '74vh'};
          object-fit: contain;
          background: #000;
        }
        .xpengu-player .plyr--fullscreen-active video {
          max-height: none;
          height: 100%;
        }

        /* Volume slider always visible on desktop, not only on hover */
        @media (min-width: 769px) {
          .xpengu-player .plyr__volume { max-width: 130px; min-width: 100px; }
          .xpengu-player .plyr__volume input[type=range] { opacity: 1; }
        }

        .xpengu-player .plyr--video .plyr__controls {
          padding: 1rem 1.25rem;
        }

        .xpengu-player .plyr__play-large {
          background: rgba(255,61,61,0.9);
          border: 3px solid rgba(255,255,255,0.3);
          border-radius: 50%;
          width: 72px;
          height: 72px;
          backdrop-filter: blur(8px);
          transition: transform 0.15s ease, background 0.15s ease;
        }

        .xpengu-player .plyr__play-large:hover {
          background: #ff3d3d;
          transform: scale(1.08);
        }

        .xpengu-player .plyr__progress input[type=range]::-webkit-slider-thumb {
          background: #ff3d3d;
          box-shadow: 0 0 0 3px rgba(255,61,61,0.3);
        }

        .xpengu-player .plyr--full-ui input[type=range] {
          color: #ff3d3d;
        }
      `}</style>
    </div>
  )
}
