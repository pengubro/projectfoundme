'use client'
import { useState, useEffect } from 'react'
import XPenguLogo from '@/components/xPenguLogo.js'

export default function AgeGate() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const verified = localStorage.getItem('xpengu_age_verified')
    if (!verified) {
      setShow(true)
      document.body.style.overflow = 'hidden'
    }
  }, [])

  const handleEnter = () => {
    localStorage.setItem('xpengu_age_verified', 'true')
    setShow(false)
    document.body.style.overflow = ''
  }

  const handleExit = () => {
    window.location.href = 'https://www.google.com'
  }

  if (!show) return null

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="agegate-title" style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1.5rem', overflowY: 'auto',
      background: '#0a0a0a',
    }}>
      <div style={{
        textAlign: 'center', maxWidth: '520px', width: '100%',
        padding: '2.5rem 2.25rem 2rem',
        background: '#111111',
        border: '1px solid #262626',
        borderTop: '3px solid #ff3d3d',
        borderRadius: '2px',
      }}>

        <XPenguLogo size="hero" />

        <p id="agegate-title" style={{
          fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.16em',
          color: '#8a8a8a', margin: '1.25rem 0 1.75rem', fontWeight: 600, lineHeight: 1.6,
        }}>
          This sanctuary holds the top 1% of adult content -- for legendary audiences only
        </p>

        <div style={{ height: '1px', background: '#262626', marginBottom: '1.75rem' }} />

        <p style={{
          fontSize: '1rem', fontWeight: 700, lineHeight: 1.7,
          color: '#fff', marginBottom: '2rem',
        }}>
          Are you aged 18+ and wise enough to know that what you watch is fantasy
          and conscious enough to enjoy this space without letting it shape how you
          see or treat real people? Because the real world and people
          deserve far more respect and kindness.
        </p>

        <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleEnter}
            autoFocus
            style={{
              flex: '1 1 180px', maxWidth: '220px',
              padding: '1rem 1.5rem', borderRadius: '2px',
              fontWeight: 800, fontSize: '0.98rem', color: '#fff',
              background: 'var(--accent-fill)', border: '1px solid #ff3d3d', cursor: 'pointer',
            }}
          >
            Yes, I am 18+ -- Enter
          </button>

          <button
            onClick={handleExit}
            style={{
              flex: '1 1 180px', maxWidth: '220px',
              padding: '1rem 1.5rem', borderRadius: '2px',
              fontWeight: 700, fontSize: '0.98rem', color: '#bdbdbd',
              background: 'transparent', border: '1px solid #3a3a3a', cursor: 'pointer',
            }}
          >
            No, Take Me Away
          </button>
        </div>

        <p style={{
          fontSize: '0.72rem', lineHeight: 1.7, color: '#7d7d7d',
          marginTop: '2rem', paddingTop: '1.4rem',
          borderTop: '1px solid #262626',
        }}>
          By entering you confirm you are 18+ and accept our Terms of Service.
          All content on this site is consensual and legal. For any content
          concerns or removal requests -- we respond within 24 hours.
          This site is operated with integrity
        </p>
      </div>
    </div>
  )
}
