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
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 99999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      background: 'radial-gradient(ellipse at center, #1a0000 0%, #000000 75%)',
    }}>
      <div style={{
        textAlign: 'center',
        maxWidth: '520px',
        width: '100%',
        padding: '3rem 2.25rem',
        borderRadius: '24px',
        background: 'rgba(15,15,15,0.98)',
        border: '1px solid rgba(255,61,61,0.25)',
        boxShadow: '0 40px 100px rgba(0,0,0,0.8)',
      }}>

       <XPenguLogo size="hero" />

        <h1 style={{
          fontSize: '2.4rem', fontWeight: 900, marginBottom: '0.4rem',
          letterSpacing: '-0.03em', lineHeight: 1.05,
          background: 'linear-gradient(90deg, #ff3d3d, #ff9500, #ff3d3d)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>
          
        </h1>

        <p style={{
          fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.16em',
          color: '#666', marginBottom: '2rem', fontWeight: 600,
        }}>
            This sanctuary holds the top 1% of adult content -- for legendary audiences only

        </p>

        <div style={{
          height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(255,61,61,0.3), transparent)',
          marginBottom: '1.75rem',
        }} />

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
            style={{
              flex: '1 1 180px', maxWidth: '220px',
              padding: '1rem 1.5rem', borderRadius: '14px',
              fontWeight: 800, fontSize: '0.98rem', color: '#fff',
              background: 'linear-gradient(135deg, #ff3d3d, #cc2200)',
              border: 'none', cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(255,61,61,0.35)',
            }}
          >
            Yes, I am 18+ -- Enter
          </button>

          <button
            onClick={handleExit}
            style={{
              flex: '1 1 180px', maxWidth: '220px',
              padding: '1rem 1.5rem', borderRadius: '14px',
              fontWeight: 700, fontSize: '0.98rem', color: '#999',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.12)',
              cursor: 'pointer',
            }}
          >
            No, Take Me Away
          </button>
        </div>

        <p style={{
          fontSize: '0.7rem', lineHeight: 1.7, color: '#444',
          marginTop: '2rem', paddingTop: '1.4rem',
          borderTop: '1px solid rgba(255,255,255,0.06)',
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