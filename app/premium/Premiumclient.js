'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import Turnstile from '@/components/Turnstile'
import Link from 'next/link'

// ── Feature list ───────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
      </svg>
    ),
    label: 'Zero ads. Ever.',
    free: false,
    premium: true,
    description: 'No banners, no popups, no pre-rolls. Just content.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
    label: 'Premium-only content',
    free: false,
    premium: true,
    description: 'Access our most elite curated drops that free users never see.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
    label: '4K streaming quality',
    free: false,
    premium: true,
    description: 'Maximum resolution, no throttling, no compression.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    ),
    label: 'Unlimited watch later',
    free: '20 videos',
    premium: 'Unlimited',
    description: 'Save everything. Your vault, your rules.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    label: 'Priority comments',
    free: false,
    premium: true,
    description: 'Your comments get a crown badge and show up first.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
        <polyline points="17 6 23 6 23 12" />
      </svg>
    ),
    label: 'Early access to new drops',
    free: false,
    premium: true,
    description: 'See new curated content 24 hours before everyone else.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
    label: 'Support the curation',
    free: false,
    premium: true,
    description: 'You directly fund the only human-curated adult platform on the internet.',
  },
]

const FAQS = [
  {
    q: 'When does Premium launch?',
    a: 'We\'re putting the final touches on payments. Join the waitlist and you\'ll be the first to know, plus get a launch discount.',
  },
  {
    q: 'Will there be a free trial?',
    a: 'Yes. Waitlist members get first access to a free trial when we launch. Joining the list locks in that perk.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Absolutely. No contracts, no nonsense. Cancel in one click and your access continues until the end of the billing period.',
  },
  {
    q: 'What payment methods will you accept?',
    a: 'Credit card, debit card via Stripe. Crypto options are on the roadmap for those who prefer to stay anonymous.',
  },
  {
    q: 'Is my payment info safe?',
    a: 'We never touch your card details. Payments go through Stripe, the same processor used by Amazon and Google.',
  },
  {
    q: 'What makes xPengu different from free tube sites?',
    a: 'Every single video is hand-picked by a real human curator with a score and a note explaining why it made the cut. No algorithm. No filler. No rage-bait thumbnails. Just the actual good stuff.',
  },
]

// ── Animated counter ───────────────────────────────────────────────────────────
function AnimatedNumber({ target, suffix = '' }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        let start = 0
        const duration = 1200
        const step = 16
        const increment = target / (duration / step)
        const timer = setInterval(() => {
          start += increment
          if (start >= target) {
            setCount(target)
            clearInterval(timer)
          } else {
            setCount(Math.floor(start))
          }
        }, step)
      }
    }, { threshold: 0.5 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [target])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

// ── FAQ Item ───────────────────────────────────────────────────────────────────
function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      style={{
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '14px',
        overflow: 'hidden',
        transition: 'border-color 0.2s',
        borderColor: open ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)',
      }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', textAlign: 'left',
          padding: '1.1rem 1.25rem',
          background: open ? 'var(--surface)' : 'transparent',
          border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
          transition: 'background 0.2s',
        }}
      >
        <span style={{ fontSize: '0.925rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1.4 }}>
          {q}
        </span>
        <div style={{
          transform: open ? 'rotate(45deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s',
          flexShrink: 0,
          color: 'var(--text2)',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </div>
      </button>
      {open && (
        <div style={{
          padding: '0 1.25rem 1.1rem',
          fontSize: '0.875rem', color: 'var(--text2)',
          lineHeight: 1.7,
          background: 'var(--surface)',
        }}>
          {a}
        </div>
      )}
    </div>
  )
}

// ── Waitlist Form ──────────────────────────────────────────────────────────────
function WaitlistForm({ supabase }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState(null) // null | loading | success | duplicate | error
  const [mounted, setMounted] = useState(false)
  const [token, setToken] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [armed, setArmed] = useState(false)
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    setMounted(true)
    // Prefill if logged in
    const prefill = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) setEmail(user.email)
    }
    prefill()
  }, [])

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@') || !token) return
    setStatus('loading')
    setErrMsg('')
    let result = 'error'
    try {
      const res = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'waitlist', email: email.trim().toLowerCase(), token }),
      })
      const j = await res.json().catch(() => ({}))
      if (res.ok && j.ok) result = j.duplicate ? 'duplicate' : 'success'
      else setErrMsg(j.error || '')
    } catch (err) {
      result = 'error'
    }
    setToken('')
    setResetKey((k) => k + 1)
    setStatus(result)
  }

  if (!mounted) return null

  if (status === 'success') return (
    <div style={{
      textAlign: 'center',
      padding: '1.5rem',
      background: 'rgba(27,175,122,0.08)',
      border: '1px solid rgba(27,175,122,0.25)',
      borderRadius: '16px',
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: '50%',
        background: 'rgba(27,175,122,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 0.75rem',
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1baf7a" strokeWidth="2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <p style={{ fontSize: '1rem', fontWeight: 800, color: '#1baf7a', marginBottom: '4px' }}>
        You are on the list.
      </p>
      <p style={{ fontSize: '0.82rem', color: 'var(--text2)' }}>
        We will hit your inbox the second Premium drops.
      </p>
    </div>
  )

  if (status === 'duplicate') return (
    <div style={{
      textAlign: 'center',
      padding: '1.25rem',
      background: 'rgba(255,149,0,0.08)',
      border: '1px solid rgba(255,149,0,0.2)',
      borderRadius: '16px',
    }}>
      <p style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ff9500', marginBottom: '4px' }}>
        Already on the list.
      </p>
      <p style={{ fontSize: '0.82rem', color: 'var(--text2)' }}>
        You are already signed up. We will reach out soon.
      </p>
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onFocus={() => setArmed(true)}
          maxLength={254}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          placeholder="your@email.com"
          style={{
            flex: 1,
            minWidth: '200px',
            padding: '13px 16px',
            background: 'var(--surface2)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
            color: 'var(--text)',
            fontSize: '0.9rem',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={status === 'loading' || !email.trim() || !token}
          style={{
            padding: '13px 24px',
            background: 'linear-gradient(135deg, #f5c518, #ff9500)',
            color: '#000',
            border: 'none', borderRadius: '12px',
            fontSize: '0.9rem', fontWeight: 800,
            cursor: status === 'loading' ? 'not-allowed' : 'pointer',
            opacity: status === 'loading' ? 0.7 : 1,
            whiteSpace: 'nowrap',
            letterSpacing: '0.02em',
          }}
        >
          {status === 'loading' ? 'Joining...' : 'Join Waitlist'}
        </button>
      </div>
      {armed && <Turnstile onToken={setToken} resetKey={resetKey} />}
      {status === 'error' && (
        <p style={{ fontSize: '0.78rem', color: '#ff6b6b', marginTop: '8px' }}>
          {errMsg || 'Something went wrong. Try again or email us directly.'}
        </p>
      )}
      <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '10px', textAlign: 'center', opacity: 0.7 }}>
        No spam. One email when we launch. Unsubscribe anytime.
      </p>
    </div>
  )
}

// ── Main Premium Page ──────────────────────────────────────────────────────────
export default function PremiumPage() {
  const supabase = createClient()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  if (!mounted) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '6rem' }}>

      {/* ── HERO ── */}
      <div style={{
        padding: '5rem 1.5rem 4rem',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glow blob */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -60%)',
          width: '600px', height: '400px',
          background: 'radial-gradient(ellipse, rgba(245,197,24,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* Coming soon pill */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '7px',
          background: 'rgba(245,197,24,0.1)',
          border: '1px solid rgba(245,197,24,0.25)',
          borderRadius: '999px',
          padding: '6px 16px',
          marginBottom: '1.5rem',
        }}>
          <div style={{
            width: 7, height: 7, borderRadius: '50%',
            background: '#f5c518',
            boxShadow: '0 0 8px #f5c518',
            animation: 'pulse 2s infinite',
          }} />
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f5c518', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Coming Soon
          </span>
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          fontWeight: 900,
          color: 'var(--text)',
          letterSpacing: '-0.03em',
          lineHeight: 1.1,
          marginBottom: '1.25rem',
          maxWidth: '700px',
          margin: '0 auto 1.25rem',
        }}>
          The internet has{' '}
          <span style={{
            background: 'linear-gradient(135deg, #f5c518, #ff9500)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            enough slop.
          </span>
        </h1>

        <p style={{
          fontSize: '1.1rem',
          color: 'var(--text2)',
          maxWidth: '520px',
          margin: '0 auto 1rem',
          lineHeight: 1.7,
        }}>
          xPengu Premium is for people who actually have taste.
          No ads, no algorithm, no filler content. Just the best stuff on the internet,
          hand-picked by a real human who watches so you don't have to.
        </p>

        <p style={{
          fontSize: '2.5rem',
          fontWeight: 900,
          color: 'var(--text)',
          letterSpacing: '-0.03em',
          marginBottom: '0.25rem',
        }}>
          $9.99
          <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text2)' }}>/month</span>
        </p>
        <p style={{ fontSize: '0.82rem', color: 'var(--text2)', marginBottom: '2.5rem', opacity: 0.7 }}>
          Cancel anytime. No questions asked.
        </p>

        {/* Waitlist form in hero */}
        <div style={{ maxWidth: '480px', margin: '0 auto' }}>
          <WaitlistForm supabase={supabase} />
        </div>
      </div>

      {/* ── SOCIAL PROOF NUMBERS ── */}
      <div style={{
        background: 'var(--surface)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '2.5rem 1.5rem',
      }}>
        <div style={{
          maxWidth: '800px', margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '2rem',
          textAlign: 'center',
        }}>
          {[
            { value: 100, suffix: '%', label: 'Human curated' },
            { value: 0, suffix: ' ads', label: 'On Premium' },
            { value: 9.99, suffix: '/mo', label: 'Flat price forever' },
          ].map(s => (
            <div key={s.label}>
              <div style={{
                fontSize: '2.5rem', fontWeight: 900,
                color: 'var(--text)', letterSpacing: '-0.03em',
                lineHeight: 1,
                background: 'linear-gradient(135deg, #f5c518, #ff9500)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                {s.value === 9.99 ? '$9.99' : <AnimatedNumber target={s.value} suffix={s.suffix} />}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text2)', marginTop: '6px', fontWeight: 600 }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── FEATURE COMPARISON ── */}
      <div style={{ maxWidth: '860px', margin: '5rem auto 0', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{
            fontSize: 'clamp(1.6rem, 4vw, 2.2rem)',
            fontWeight: 900, color: 'var(--text)',
            letterSpacing: '-0.02em', marginBottom: '0.75rem',
          }}>
            Free is fine.{' '}
            <span style={{
              background: 'linear-gradient(135deg, #f5c518, #ff9500)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              Premium is different.
            </span>
          </h2>
          <p style={{ fontSize: '0.95rem', color: 'var(--text2)', lineHeight: 1.6 }}>
            You can keep using xPengu for free forever. Premium is for people who want the full experience.
          </p>
        </div>

        {/* Comparison table */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 120px 160px',
            gap: '0',
            padding: '1rem 1.5rem',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            background: 'var(--surface2)',
          }}>
            <div />
            <div style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 800, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Free
            </div>
            <div style={{
              textAlign: 'center',
              background: 'linear-gradient(135deg, rgba(245,197,24,0.15), rgba(255,149,0,0.15))',
              borderRadius: '10px',
              padding: '6px 0',
            }}>
              <span style={{
                fontSize: '0.78rem', fontWeight: 800,
                background: 'linear-gradient(135deg, #f5c518, #ff9500)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textTransform: 'uppercase', letterSpacing: '0.08em',
              }}>
                Premium
              </span>
            </div>
          </div>

          {/* Rows */}
          {FEATURES.map((f, i) => (
            <div key={f.label} style={{
              display: 'grid',
              gridTemplateColumns: '1fr 120px 160px',
              padding: '1rem 1.5rem',
              borderBottom: i < FEATURES.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              alignItems: 'center',
              gap: '0',
            }}>
              {/* Feature info */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ color: 'var(--text2)', flexShrink: 0, marginTop: '1px' }}>
                  {f.icon}
                </div>
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)', margin: '0 0 2px' }}>
                    {f.label}
                  </p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text2)', margin: 0, lineHeight: 1.4 }}>
                    {f.description}
                  </p>
                </div>
              </div>

              {/* Free */}
              <div style={{ textAlign: 'center' }}>
                {f.free === false ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff3d3d" strokeWidth="2.5" style={{ margin: '0 auto', display: 'block' }}>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                ) : (
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text2)' }}>{f.free}</span>
                )}
              </div>

              {/* Premium */}
              <div style={{ textAlign: 'center' }}>
                {f.premium === true ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1baf7a" strokeWidth="2.5" style={{ margin: '0 auto', display: 'block' }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1baf7a' }}>{f.premium}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── PRICING CARD ── */}
      <div style={{ maxWidth: '460px', margin: '5rem auto 0', padding: '0 1.5rem' }}>
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(245,197,24,0.2)',
          borderRadius: '24px',
          padding: '2.5rem',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 0 80px rgba(245,197,24,0.06)',
        }}>
          {/* Background glow */}
          <div style={{
            position: 'absolute', top: 0, right: 0,
            width: '200px', height: '200px',
            background: 'radial-gradient(circle, rgba(245,197,24,0.08) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />

          {/* Crown icon */}
          <div style={{
            width: 56, height: 56, borderRadius: '16px',
            background: 'linear-gradient(135deg, rgba(245,197,24,0.2), rgba(255,149,0,0.2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: '1.25rem',
          }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>

          <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)', marginBottom: '0.4rem' }}>
            xPengu Premium
          </h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text2)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            One flat price. Everything unlocked. No surprises.
          </p>

          <div style={{ marginBottom: '1.75rem' }}>
            <span style={{ fontSize: '3rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.04em' }}>
              $9.99
            </span>
            <span style={{ fontSize: '1rem', color: 'var(--text2)', fontWeight: 500 }}> / month</span>
          </div>

          {/* Feature checkmarks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '2rem' }}>
            {['No ads, ever', 'Premium-only content', '4K streaming', 'Unlimited saves', 'Early access drops'].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  background: 'rgba(27,175,122,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1baf7a" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span style={{ fontSize: '0.875rem', color: 'var(--text)', fontWeight: 500 }}>{item}</span>
              </div>
            ))}
          </div>

          <WaitlistForm supabase={supabase} />
        </div>
      </div>

      {/* ── MANIFESTO ── */}
      <div style={{ maxWidth: '640px', margin: '5rem auto 0', padding: '0 1.5rem', textAlign: 'center' }}>
        <h2 style={{
          fontSize: 'clamp(1.4rem, 3.5vw, 1.9rem)',
          fontWeight: 900, color: 'var(--text)',
          letterSpacing: '-0.02em', marginBottom: '1.25rem', lineHeight: 1.3,
        }}>
          Why does a curated platform even exist?
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            'Tube sites are algorithmic slop farms. They reward clickbait thumbnails and rage-bait titles. They do not reward quality.',
            'We watch everything before it goes live. Every video has a curation score and a note from a real human explaining exactly why it made the cut.',
            'Premium funds that curation. $9.99/month means we can keep doing this without selling your data or plastering ads everywhere.',
            'You are not the product here. You are the audience.',
          ].map((text, i) => (
            <div key={i} style={{
              background: 'var(--surface)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '14px',
              padding: '1.1rem 1.4rem',
              fontSize: '0.9rem',
              color: 'var(--text2)',
              lineHeight: 1.7,
              textAlign: 'left',
              borderLeft: '3px solid var(--accent)',
            }}>
              {text}
            </div>
          ))}
        </div>
      </div>

      {/* ── FAQ ── */}
      <div style={{ maxWidth: '680px', margin: '5rem auto 0', padding: '0 1.5rem' }}>
        <h2 style={{
          fontSize: 'clamp(1.4rem, 3.5vw, 1.9rem)',
          fontWeight: 900, color: 'var(--text)',
          letterSpacing: '-0.02em', marginBottom: '1.75rem',
          textAlign: 'center',
        }}>
          Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {FAQS.map(faq => <FAQItem key={faq.q} q={faq.q} a={faq.a} />)}
        </div>
      </div>

      {/* ── FINAL CTA ── */}
      <div style={{
        maxWidth: '560px', margin: '5rem auto 0', padding: '0 1.5rem',
        textAlign: 'center',
      }}>
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '24px',
          padding: '3rem 2rem',
        }}>
          <h2 style={{
            fontSize: '1.6rem', fontWeight: 900,
            color: 'var(--text)', letterSpacing: '-0.02em',
            marginBottom: '0.75rem',
          }}>
            Be first in line.
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1.75rem' }}>
            Waitlist members get early access, a free trial, and a launch discount.
            Takes 5 seconds to sign up.
          </p>
          <WaitlistForm supabase={supabase} />
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(0.85); }
        }
      `}</style>
    </div>
  )
}
