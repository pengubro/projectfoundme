'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import XPenguLogo from '@/components/xPenguLogo.js'

export default function Footer() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null

  const year = new Date().getFullYear()

  return (
    <footer style={{
      background: 'var(--surface)',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      marginTop: '4rem',
      paddingTop: '3rem',
      paddingBottom: '2rem',
    }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 1.5rem' }}>

        {/* Top section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '2.5rem',
          marginBottom: '3rem',
        }}>

          {/* Brand column */}
          <div style={{ gridColumn: 'span 1' }}>
            <div style={{ marginBottom: '1rem' }}>
              <XPenguLogo size="navbar" />
            </div>
            <p style={{
              fontSize: '0.82rem', color: 'var(--text2)',
              lineHeight: 1.7, marginBottom: '1rem', maxWidth: '240px',
            }}>
              A human-curated adult platform. Every video hand-picked. No algorithm. No filler.
            </p>
            {/* Support button */}
            <Link href="/donate" style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '8px 16px', borderRadius: '2px',
              background: 'rgba(255,61,61,0.08)',
              border: '1px solid rgba(255,61,61,0.2)',
              color: '#ff6b6b', fontSize: '0.78rem', fontWeight: 700,
              textDecoration: 'none', transition: 'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,61,61,0.15)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,61,61,0.08)' }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              Support the Admin
            </Link>
          </div>

          {/* Platform column */}
          <div>
            <h3 style={{
              fontSize: '0.72rem', fontWeight: 800, color: 'var(--text)',
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem',
            }}>
              Platform
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { href: '/', label: 'Home' },
                { href: '/submit', label: 'Submit a Video' },
                { href: '/premium', label: 'Go Premium' },
                { href: '/donate', label: 'Support Us' },
              ].map(l => (
                <Link key={l.href} href={l.href} style={{
                  fontSize: '0.85rem', color: 'var(--text2)',
                  textDecoration: 'none', transition: 'color 0.15s',
                }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Account column */}
          <div>
            <h3 style={{
              fontSize: '0.72rem', fontWeight: 800, color: 'var(--text)',
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem',
            }}>
              Account
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { href: '/login', label: 'Login' },
                { href: '/register', label: 'Create Account' },
                { href: '/profile', label: 'My Profile' },
                { href: '/premium', label: 'Upgrade to Premium' },
              ].map(l => (
                <Link key={l.href} href={l.href} style={{
                  fontSize: '0.85rem', color: 'var(--text2)',
                  textDecoration: 'none', transition: 'color 0.15s',
                }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Legal column */}
          <div>
            <h3 style={{
              fontSize: '0.72rem', fontWeight: 800, color: 'var(--text)',
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem',
            }}>
              Legal
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { href: '/terms', label: 'Terms of Service' },
                { href: '/privacy', label: 'Privacy Policy' },
                { href: '/dmca', label: 'DMCA Takedown' },
                { href: '/about', label: 'About and FAQ' },
                { href: '/compliance', label: 'Compliance & Reporting' },
              ].map(l => (
                <Link key={l.href} href={l.href} style={{
                  fontSize: '0.85rem', color: 'var(--text2)',
                  textDecoration: 'none', transition: 'color 0.15s',
                }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Age warning */}
        <div style={{
          background: 'rgba(255,61,61,0.05)',
          border: '1px solid rgba(255,61,61,0.12)',
          borderRadius: '2px',
          padding: '12px 16px',
          marginBottom: '2rem',
          display: 'flex', alignItems: 'flex-start', gap: '10px',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff6b6b" strokeWidth="2" style={{ flexShrink: 0, marginTop: '1px' }}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <p style={{ fontSize: '0.75rem', color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>
            <strong style={{ color: 'var(--text)' }}>18+ Only.</strong>{' '}
            This website contains adult content and is strictly for users aged 18 and over.
            By continuing to use this site you confirm you are of legal age in your jurisdiction.
            All performers are 18+ years of age. All content is consensual.
          </p>
        </div>

        {/* Bottom bar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '0.75rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid rgba(255,255,255,0.05)',
        }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text2)', margin: 0 }}>
            &copy; {year} xPengu. All rights reserved. Operated anonymously.
          </p>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
            {[
              { href: '/terms', label: 'Terms' },
              { href: '/privacy', label: 'Privacy' },
              { href: '/dmca', label: 'DMCA' },
              { href: '/compliance', label: 'Compliance' },
            ].map(l => (
              <Link key={l.href} href={l.href} style={{
                fontSize: '0.75rem', color: 'var(--text2)',
                textDecoration: 'none', transition: 'color 0.15s',
              }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
