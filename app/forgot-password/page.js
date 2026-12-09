'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { Mail, ArrowLeft } from 'lucide-react'

export default function ForgotPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/forgot-password/reset-password`,
    })

    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    setSent(true)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <div style={{
        position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '400px', pointerEvents: 'none',
        background: 'radial-gradient(ellipse, rgba(255,61,61,0.07) 0%, transparent 70%)',
        filter: 'blur(40px)',
      }} />

      <div style={{ width: '100%', maxWidth: '420px', position: 'relative' }}>
        <div style={{
          background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px', padding: '2rem', boxShadow: '0 40px 80px rgba(0,0,0,0.4)',
        }}>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
            Reset password
          </h1>

          {sent ? (
            <p style={{ color: 'var(--text2)', lineHeight: 1.7, fontSize: '0.9rem' }}>
              If an account exists for <strong style={{ color: 'var(--text)' }}>{email}</strong>, a reset link is on its way.
              Open it on this same device and browser. Check spam if it takes more than a minute.
            </p>
          ) : (
            <>
              <p style={{ color: 'var(--text2)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                Enter your email and we'll send you a link to set a new password.
              </p>

              {error && (
                <div style={{
                  background: 'rgba(255,61,61,0.1)', border: '1px solid rgba(255,61,61,0.3)',
                  borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem',
                  color: '#ff6b6b', fontSize: '0.875rem', fontWeight: 500,
                }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  placeholder="you@example.com"
                  style={{
                    width: '100%', padding: '0.75rem 1rem', background: 'var(--surface2)',
                    border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px',
                    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                  }}
                  onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
                />
                <button
                  type="submit" disabled={loading}
                  style={{
                    width: '100%', padding: '0.875rem',
                    background: loading ? 'rgba(255,61,61,0.5)' : 'linear-gradient(135deg, #ff3d3d, #cc2200)',
                    border: 'none', borderRadius: '12px', color: '#fff', fontSize: '0.95rem', fontWeight: 800,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    boxShadow: loading ? 'none' : '0 8px 24px rgba(255,61,61,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                  }}
                >
                  <Mail size={16} />
                  {loading ? 'Sending...' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
          <Link href="/login" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
