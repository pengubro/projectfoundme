'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function NotFound() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--background)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      textAlign: 'center',
    }}>
      <div>
        {/* Giant 404 */}
        <div style={{
          fontSize: 'clamp(6rem, 20vw, 12rem)',
          fontWeight: 900,
          letterSpacing: '-0.05em',
          lineHeight: 1,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '0',
          userSelect: 'none',
        }}>
          404
        </div>

        {/* Penguin */}
        <div style={{
          fontSize: '3rem',
          marginBottom: '1.5rem',
          marginTop: '-1rem',
        }}>
          <svg width="64" height="64" viewBox="0 0 100 100" style={{ margin: '0 auto', display: 'block' }}>
            <ellipse cx="50" cy="55" rx="28" ry="35" fill="#1a1a2e" stroke="#ff3d3d" strokeWidth="2.5" />
            <ellipse cx="50" cy="60" rx="16" ry="22" fill="white" opacity="0.9" />
            <circle cx="42" cy="45" r="5" fill="white" />
            <circle cx="58" cy="45" r="5" fill="white" />
            <circle cx="42" cy="45" r="2.5" fill="#1a1a2e" />
            <circle cx="58" cy="45" r="2.5" fill="#1a1a2e" />
            <ellipse cx="50" cy="52" rx="6" ry="4" fill="#ff9500" />
            <ellipse cx="28" cy="65" rx="10" ry="6" fill="#1a1a2e" stroke="#ff3d3d" strokeWidth="2" transform="rotate(-20 28 65)" />
            <ellipse cx="72" cy="65" rx="10" ry="6" fill="#1a1a2e" stroke="#ff3d3d" strokeWidth="2" transform="rotate(20 72 65)" />
            {/* Crown */}
            <polygon points="35,22 40,12 50,18 60,12 65,22 50,19" fill="#f5c518" stroke="#ff9500" strokeWidth="1" />
          </svg>
        </div>

        <h1 style={{
          fontSize: 'clamp(1.4rem, 4vw, 2rem)',
          fontWeight: 900,
          color: 'var(--text)',
          letterSpacing: '-0.02em',
          marginBottom: '0.75rem',
        }}>
          The penguin looked everywhere.
        </h1>

        <p style={{
          fontSize: '1rem',
          color: 'var(--text2)',
          maxWidth: '400px',
          margin: '0 auto 2rem',
          lineHeight: 1.7,
        }}>
          This page does not exist, got moved or was never here in the first place.
          The curator did not approve this URL.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/" style={{
            padding: '12px 28px',
            background: 'var(--accent)',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '0.9rem', fontWeight: 800,
            textDecoration: 'none',
            display: 'inline-flex', alignItems: 'center', gap: '6px',
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Back to Home
          </Link>
          <Link href="/submit" style={{
            padding: '12px 28px',
            background: 'var(--surface)',
            color: 'var(--text)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            fontSize: '0.9rem', fontWeight: 700,
            textDecoration: 'none',
          }}>
            Submit a Video
          </Link>
        </div>
      </div>
    </div>
  )
}