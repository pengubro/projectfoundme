'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import Link from 'next/link'

// ─────────────────────────────────────────────────────────────────────────────
// EDIT THESE VALUES WHEN YOU ARE READY
// Replace the placeholder text with your real wallet addresses and Ko-fi link
// ─────────────────────────────────────────────────────────────────────────────
const KOFI_URL = 'https://ko-fi.com/adminofxpengu' // your Ko-fi link
const WALLETS = [
  {
    name: 'Solana',
    symbol: 'SOL',
    address: 'CwQbuhvwQqWQxzKUPJHqEfoYM4eHb1fGWH6XqTS9YEy2', // paste your Phantom SOL address here
    color: '#9945ff',
    bg: 'rgba(153,69,255,0.1)',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M4 17.5h13.5l2.5-2.5H6.5L4 17.5z" fill="#9945ff" />
        <path d="M4 9.5h13.5l2.5-2.5H6.5L4 9.5z" fill="#9945ff" />
        <path d="M6.5 13.5H20l-2.5 2.5H4l2.5-2.5z" fill="#9945ff" />
      </svg>
    ),
  },
  {
    name: 'Bitcoin',
    symbol: 'BTC',
    address: 'bc1qf8h6n3v7rgqp97qprzjxdxlramhyas44zfdydr', // paste your BTC address here
    color: '#f7931a',
    bg: 'rgba(247,147,26,0.1)',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="#f7931a" strokeWidth="1.5" />
        <path d="M9 8h4.5a2 2 0 0 1 0 4H9m0 0h5a2 2 0 0 1 0 4H9M9 8V6m0 10v2m3-12v2m0 10v2" stroke="#f7931a" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Ethereum',
    symbol: 'ETH',
    address: '0x40684E6CC6177Cff29891D124DE301f2cb20a6A0', // paste your ETH address here
    color: '#627eea',
    bg: 'rgba(98,126,234,0.1)',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L5 12.5l7 4 7-4L12 2z" fill="#627eea" opacity="0.8" />
        <path d="M5 12.5L12 22l7-9.5-7 4-7-4z" fill="#627eea" />
      </svg>
    ),
  },
]
// ─────────────────────────────────────────────────────────────────────────────

// Donation tiers
const TIERS = [
  {
    id: 'wifi',
    label: 'Cover his WiFi',
    amount: '$5',
    description: 'The admin is literally analyzing whole internet on your behalf. Least you can do if you want to support him.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 12.55a11 11 0 0 1 14.08 0" />
        <path d="M1.42 9a16 16 0 0 1 21.16 0" />
        <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
        <circle cx="12" cy="20" r="1" fill="currentColor" />
      </svg>
    ),
    color: '#2a78d6',
    bg: 'rgba(42,120,214,0.1)',
  },
  {
    id: 'lights',
    label: 'Keep the lights on',
    amount: '$15',
    description: 'Servers cost money, Curation costs time, You get it.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 1 7 7c0 2.6-1.4 4.9-3.5 6.2V17H8.5v-1.8A7 7 0 0 1 5 9a7 7 0 0 1 7-7z" />
      </svg>
    ),
    color: '#ff9500',
    bg: 'rgba(255,149,0,0.1)',
    popular: true,
  },
  {
    id: 'drop',
    label: 'Fund the next drop',
    amount: '$30',
    description: 'This goes directly into finding the next piece of elite content.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    color: '#1baf7a',
    bg: 'rgba(27,175,122,0.1)',
  },
  {
    id: 'legend',
    label: 'You are the real one',
    amount: 'Any amount',
    description: 'No seriously, You did not have to do this But Respect for you and thanks im grateful and we will work hard.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
    color: '#ff3d3d',
    bg: 'rgba(255,61,61,0.1)',
  },
]

// Wallet copy button
function WalletCard({ wallet }) {
  const [copied, setCopied] = useState(false)
  const isPlaceholder = wallet.address.startsWith('YOUR_')

  const copy = () => {
    if (isPlaceholder) return
    navigator.clipboard.writeText(wallet.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{
      background: 'var(--surface)',
      border: `1px solid ${wallet.color}30`,
      borderRadius: '16px',
      padding: '1.25rem',
      transition: 'border-color 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.75rem' }}>
        <div style={{
          width: 38, height: 38, borderRadius: '10px',
          background: wallet.bg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {wallet.icon}
        </div>
        <div>
          <p style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', margin: 0 }}>
            {wallet.name}
          </p>
          <p style={{ fontSize: '0.72rem', color: 'var(--text2)', margin: 0, fontWeight: 600 }}>
            {wallet.symbol}
          </p>
        </div>
      </div>

      <div style={{
        background: 'var(--surface2)',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '8px',
      }}>
        <span style={{
          fontSize: '0.72rem',
          color: isPlaceholder ? 'var(--text2)' : 'var(--text)',
          fontFamily: 'monospace',
          wordBreak: 'break-all',
          lineHeight: 1.4,
          opacity: isPlaceholder ? 0.5 : 1,
        }}>
          {isPlaceholder ? 'Address coming soon' : wallet.address}
        </span>
        {!isPlaceholder && (
          <button
            onClick={copy}
            style={{
              background: copied ? 'rgba(27,175,122,0.15)' : 'var(--surface)',
              border: `1px solid ${copied ? 'rgba(27,175,122,0.3)' : 'rgba(255,255,255,0.1)'}`,
              borderRadius: '8px',
              padding: '5px 10px',
              color: copied ? '#1baf7a' : 'var(--text2)',
              fontSize: '0.72rem', fontWeight: 700,
              cursor: 'pointer', flexShrink: 0,
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: '4px',
            }}
          >
            {copied ? (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Copy
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

// Floating particles background
function Particles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    const particles = Array.from({ length: 30 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4,
      opacity: Math.random() * 0.4 + 0.1,
    }))

    let frame
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.dx
        p.y += p.dy
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(245,197,24,${p.opacity})`
        ctx.fill()
      })
      frame = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute', inset: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none',
      }}
    />
  )
}

// Main donate page
export default function DonatePage() {
  const [mounted, setMounted] = useState(false)
  const [selectedTier, setSelectedTier] = useState('lights')

  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '6rem' }}>

      {/* ── HERO ── */}
      <div style={{
        position: 'relative',
        padding: '5rem 1.5rem 4rem',
        textAlign: 'center',
        overflow: 'hidden',
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <Particles />

        {/* Glow */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -60%)',
          width: '700px', height: '400px',
          background: 'radial-gradient(ellipse, rgba(245,197,24,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'rgba(245,197,24,0.08)',
            border: '1px solid rgba(245,197,24,0.2)',
            borderRadius: '999px',
            padding: '6px 16px',
            marginBottom: '1.5rem',
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="#f5c518">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span style={{
              fontSize: '0.72rem', fontWeight: 800,
              color: '#f5c518',
              textTransform: 'uppercase', letterSpacing: '0.1em',
            }}>
              Support the Admin
            </span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2.2rem, 6vw, 3.8rem)',
            fontWeight: 900, letterSpacing: '-0.03em',
            color: 'var(--text)', lineHeight: 1.1,
            marginBottom: '1.25rem',
            maxWidth: '700px', margin: '0 auto 1.25rem',
          }}>
            There is a real person{' '}
            <span style={{
              background: 'linear-gradient(135deg, #f5c518, #ff9500)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              behind all of this.
            </span>
          </h1>

          <p style={{
            fontSize: '1.05rem', color: 'var(--text2)',
            maxWidth: '540px', margin: '0 auto 2rem',
            lineHeight: 1.8,
          }}>
            He does not want fame. He does not want followers.
            He just watches the internet so you do not have to
            and curates the best of it — anonymously, with taste and with zero corporate agenda.
          </p>

          {/* Stats row */}
          <div style={{
            display: 'flex', gap: '2rem',
            justifyContent: 'center', flexWrap: 'wrap',
            marginBottom: '2.5rem',
          }}>
            {[
              { label: 'Videos reviewed', value: '100% by hand' },
              { label: 'Corporate funding', value: '$0' },
              { label: 'Identity revealed', value: 'Never' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '1.3rem', fontWeight: 900,
                  color: 'var(--text)', letterSpacing: '-0.02em',
                  background: 'linear-gradient(135deg, #f5c518, #ff9500)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  {s.value}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text2)', fontWeight: 600, marginTop: '2px' }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* CTA scroll hint */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text2)' }}>
              Pick a tier below
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── WHO IS THE ADMIN ── */}
      <div style={{ maxWidth: '780px', margin: '4rem auto 0', padding: '0 1.5rem' }}>
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          padding: '2rem',
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: '1.5rem',
          alignItems: 'center',
        }}>
          {/* Anonymous avatar */}
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(245,197,24,0.2), rgba(255,149,0,0.2))',
            border: '2px solid rgba(245,197,24,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="1.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
              <path d="M18 8l2 2-2 2" stroke="#f5c518" strokeWidth="1.5" />
            </svg>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text)', margin: 0 }}>
                The Admin
              </h2>
              <span style={{
                fontSize: '0.65rem', fontWeight: 800,
                textTransform: 'uppercase', letterSpacing: '0.08em',
                color: '#f5c518',
                background: 'rgba(245,197,24,0.1)',
                border: '1px solid rgba(245,197,24,0.2)',
                padding: '2px 8px', borderRadius: '999px',
              }}>
                Anonymous
              </span>
              <span style={{
                fontSize: '0.65rem', fontWeight: 800,
                textTransform: 'uppercase', letterSpacing: '0.08em',
                color: '#1baf7a',
                background: 'rgba(27,175,122,0.1)',
                border: '1px solid rgba(27,175,122,0.2)',
                padding: '2px 8px', borderRadius: '999px',
              }}>
                Independent
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text2)', lineHeight: 1.7, margin: 0 }}>
              Not a company. Not a VC-backed startup. Not an algorithm.
              One person who built something real from scratch, stays anonymous by choice for peace as he wants no one to know him,
              and genuinely does not care about clout — only quality.
              If you like what xPengu is, this is where it comes from.
            </p>
          </div>
        </div>
      </div>

      {/* ── DONATION TIERS ── */}
      <div style={{ maxWidth: '780px', margin: '4rem auto 0', padding: '0 1.5rem' }}>
        <h2 style={{
          fontSize: 'clamp(1.4rem, 3.5vw, 1.9rem)',
          fontWeight: 900, color: 'var(--text)',
          letterSpacing: '-0.02em', marginBottom: '0.6rem',
          textAlign: 'center',
        }}>
          Pick your move.
        </h2>
        <p style={{
          fontSize: '0.9rem', color: 'var(--text2)',
          textAlign: 'center', marginBottom: '2rem', lineHeight: 1.6,
        }}>
          Every amount hits different. There is no wrong choice here.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1.75rem',
        }}>
          {TIERS.map(tier => (
            <div
              key={tier.id}
              onClick={() => setSelectedTier(tier.id)}
              style={{
                background: selectedTier === tier.id
                  ? tier.bg
                  : 'var(--surface)',
                border: `1px solid ${selectedTier === tier.id ? tier.color + '50' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative',
              }}
            >
              {tier.popular && (
                <div style={{
                  position: 'absolute', top: -10, right: 16,
                  background: tier.color,
                  color: '#000', fontSize: '0.65rem', fontWeight: 800,
                  padding: '3px 10px', borderRadius: '999px',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                }}>
                  Most popular
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                {/* Select circle */}
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                  border: `2px solid ${selectedTier === tier.id ? tier.color : 'rgba(255,255,255,0.2)'}`,
                  background: selectedTier === tier.id ? tier.color : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginTop: '2px', transition: 'all 0.15s',
                }}>
                  {selectedTier === tier.id && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ color: tier.color }}>{tier.icon}</div>
                      <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)' }}>
                        {tier.label}
                      </span>
                    </div>
                    <span style={{
                      fontSize: '1rem', fontWeight: 900,
                      color: tier.color,
                    }}>
                      {tier.amount}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text2)', margin: 0, lineHeight: 1.5 }}>
                    {tier.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Ko-fi donate button */}
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: '10px', width: '100%',
            padding: '16px',
            background: 'linear-gradient(135deg, #f5c518, #ff9500)',
            color: '#000', border: 'none', borderRadius: '14px',
            fontSize: '1rem', fontWeight: 900,
            textDecoration: 'none',
            letterSpacing: '0.02em',
            boxShadow: '0 8px 32px rgba(245,197,24,0.2)',
            transition: 'transform 0.15s, box-shadow 0.15s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 12px 40px rgba(245,197,24,0.3)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 8px 32px rgba(245,197,24,0.2)'
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          Support on Ko-fi
        </a>

        <p style={{
          textAlign: 'center', fontSize: '0.75rem',
          color: 'var(--text2)', marginTop: '10px', opacity: 0.6,
        }}>
          Opens Ko-fi — pay with card or PayPal. Safe, quick, no account needed.
        </p>
      </div>

      {/* ── CRYPTO SECTION ── */}
      <div style={{ maxWidth: '780px', margin: '4rem auto 0', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h2 style={{
            fontSize: '1.5rem', fontWeight: 900,
            color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: '0.5rem',
          }}>
            Prefer crypto like we love it?
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text2)', lineHeight: 1.6 }}>
            Send directly to the admin's wallet. Zero middlemen. Zero fees eaten by platforms.
            Every satoshi lands exactly where it should.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '0.85rem',
        }}>
          {WALLETS.map(w => <WalletCard key={w.symbol} wallet={w} />)}
        </div>

        <div style={{
          marginTop: '1rem',
          background: 'rgba(42,120,214,0.06)',
          border: '1px solid rgba(42,120,214,0.15)',
          borderRadius: '12px',
          padding: '12px 16px',
          fontSize: '0.78rem', color: 'var(--text2)',
          lineHeight: 1.6, textAlign: 'center',
        }}>
          Double check the address before sending. Crypto transactions are irreversible.
          SOL address also accepts USDC and USDT on the Solana network.
        </div>
      </div>

      {/* ── MANIFESTO ── */}
      <div style={{ maxWidth: '680px', margin: '5rem auto 0', padding: '0 1.5rem' }}>
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          padding: '2.5rem',
          textAlign: 'center',
        }}>
          <div style={{
            width: 50, height: 50, borderRadius: '14px',
            background: 'rgba(245,197,24,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.25rem',
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>

          <h2 style={{
            fontSize: '1.4rem', fontWeight: 900,
            color: 'var(--text)', letterSpacing: '-0.02em',
            marginBottom: '1rem', lineHeight: 1.3,
          }}>
            He built this alone.
            <br />He runs this alone.
            <br />He will exit cleanly if he prioritizes his peace when the time comes.
          </h2>

          <p style={{
            fontSize: '0.9rem', color: 'var(--text2)',
            lineHeight: 1.8, marginBottom: '1rem',
          }}>
            No investors, No team, No drama. If anyone ever has a problem with this site,
            they can reach out and get a real response. Not a legal team, Not a PR person.
            The actual person who built it.
          </p>

          <p style={{
            fontSize: '0.9rem', color: 'var(--text2)',
            lineHeight: 1.8, marginBottom: '1.5rem',
          }}>
            That is rare on the internet, Genuinely rare.
            Your donation keeps that kind of independence and rarity alive.
          </p>

          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'rgba(245,197,24,0.08)',
            border: '1px solid rgba(245,197,24,0.2)',
            borderRadius: '999px',
            padding: '8px 18px',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#f5c518">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f5c518' }}>
              Jack of all trades, Master of taste signing off.
            </span>
          </div>
        </div>
      </div>

      {/* ── CONTACT NOTE ── */}
      <div style={{ maxWidth: '680px', margin: '3rem auto 0', padding: '0 1.5rem' }}>
        <div style={{
          background: 'var(--surface2)',
          borderRadius: '14px',
          padding: '1.25rem 1.5rem',
          display: 'flex', alignItems: 'flex-start', gap: '12px',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="2" style={{ flexShrink: 0, marginTop: '2px' }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p style={{ fontSize: '0.825rem', color: 'var(--text2)', lineHeight: 1.7, margin: 0 }}>
            Got a problem with the site or the admin? Reach out.
            You will get a real response from a real person.
            No legal threats needed — just talk.{' '}
            <Link href="/dmca" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              DMCA requests go here.
            </Link>
          </p>
        </div>
      </div>

    </div>
  )
}