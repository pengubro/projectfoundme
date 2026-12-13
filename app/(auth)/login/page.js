'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { Eye, EyeOff, LogIn } from 'lucide-react'

export default function LoginPage() {
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'link_expired') {
      setError('That link expired or was already used. Sign in below, or register again to get a fresh one.')
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })

    if (error) {
      setError(
        error.message === 'Email not confirmed'
          ? 'Please confirm your email first. Check your inbox for the link.'
          : error.message
      )
      setLoading(false)
      return
    }

    // Full page load so the server sees the new session cookie straight away
    const next = new URLSearchParams(window.location.search).get('next')
    window.location.assign(next && next.startsWith('/') && !next.startsWith('//') ? next : '/')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--background)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
    }}>
      {/* Background glow */}
      <div style={{
        position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '400px', pointerEvents: 'none',
        background: 'radial-gradient(ellipse, rgba(255,61,61,0.07) 0%, transparent 70%)',
        filter: 'blur(40px)',
      }} />

      <div style={{ width: '100%', maxWidth: '420px', position: 'relative' }}>

        {/* Card */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          padding: '2rem',
          boxShadow: '0 40px 80px rgba(0,0,0,0.4)',
        }}>
          <h1 style={{
            fontSize: '1.4rem', fontWeight: 800, color: 'var(--text)',
            marginBottom: '1.5rem', letterSpacing: '-0.02em',
          }}>
            Sign in
          </h1>

          {error && (
            <div style={{
              background: 'rgba(255,61,61,0.1)',
              border: '1px solid rgba(255,61,61,0.3)',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              color: '#ff6b6b',
              fontSize: '0.875rem',
              fontWeight: 500,
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Email */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text2)', marginBottom: '0.4rem', textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                style={{
                  width: '100%', padding: '0.75rem 1rem',
                  background: 'var(--surface2)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  color: 'var(--text)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
              />
            </div>

            {/* Password */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <label style={{
                  fontSize: '0.8rem', fontWeight: 600,
                  color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  Password
                </label>
                <Link href="/forgot-password" style={{
                  fontSize: '0.75rem', color: 'var(--accent)',
                  textDecoration: 'none', fontWeight: 500,
                }}>
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{
                    width: '100%', padding: '0.75rem 3rem 0.75rem 1rem',
                    background: 'var(--surface2)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    color: 'var(--text)',
                    fontSize: '0.95rem',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--text2)', padding: '0.25rem',
                    display: 'flex', alignItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '0.875rem',
                background: loading
                  ? 'rgba(255,61,61,0.5)'
                  : 'linear-gradient(135deg, #ff3d3d, #cc2200)',
                border: 'none', borderRadius: '12px',
                color: '#fff', fontSize: '0.95rem', fontWeight: 800,
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: '0.5rem',
                boxShadow: loading ? 'none' : '0 8px 24px rgba(255,61,61,0.3)',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <LogIn size={16} />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer link */}
        <p style={{
          textAlign: 'center', marginTop: '1.5rem',
          fontSize: '0.875rem', color: 'var(--text2)',
        }}>
          No account yet?{' '}
          <Link href="/register" style={{
            color: 'var(--accent)', fontWeight: 700, textDecoration: 'none',
          }}>
            Create one. It's free
          </Link>
        </p>
      </div>
    </div>
  )
}
