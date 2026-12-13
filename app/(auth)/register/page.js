'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Eye, EyeOff, UserPlus, Check } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Password strength checker
  const getPasswordStrength = (pwd) => {
    if (pwd.length === 0) return null
    if (pwd.length < 6) return { label: 'Too short', color: '#ff3d3d', width: '20%' }
    if (pwd.length < 8) return { label: 'Weak', color: '#ff9500', width: '40%' }
    const hasUpper = /[A-Z]/.test(pwd)
    const hasNumber = /[0-9]/.test(pwd)
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd)
    const score = [hasUpper, hasNumber, hasSpecial].filter(Boolean).length
    if (score === 0) return { label: 'Fair', color: '#ffcc00', width: '55%' }
    if (score === 1) return { label: 'Good', color: '#88cc00', width: '75%' }
    return { label: 'Strong', color: '#1baf7a', width: '100%' }
  }

  const strength = getPasswordStrength(password)

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Basic username validation
    if (username.length < 3) {
      setError('Username must be at least 3 characters.')
      setLoading(false)
      return
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError('Username can only contain letters, numbers, and underscores.')
      setLoading(false)
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      setLoading(false)
      return
    }

    // Check if username is already taken
    const { data: existing } = await supabase
      .from('profiles')
      .select('username')
      .eq('username', username)
      .single()

    if (existing) {
      setError('That username is already taken. Try another.')
      setLoading(false)
      return
    }

    // Sign up with Supabase Auth
    // We pass username in metadata so the trigger can pick it up
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    // Show success: user needs to confirm email
    setSuccess(true)
    setLoading(false)
  }

  // Success state: email confirmation sent
  if (success) {
    return (
      <div style={{
        minHeight: '100vh', background: 'var(--background)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
      }}>
        <div style={{ textAlign: 'center', maxWidth: '420px' }}>
          <div style={{
            width: '72px', height: '72px', borderRadius: '50%',
            background: 'rgba(27,175,122,0.15)',
            border: '2px solid rgba(27,175,122,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.5rem',
          }}>
            <Check size={32} color="#1baf7a" />
          </div>
          <h2 style={{
            fontSize: '1.6rem', fontWeight: 900, color: 'var(--text)',
            marginBottom: '0.75rem', letterSpacing: '-0.02em',
          }}>
            Check your email
          </h2>
          <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: '2rem' }}>
            We sent a confirmation link to <strong style={{ color: 'var(--text)' }}>{email}</strong>.
            Click it to activate your account and join the top 1%.
          </p>
          <Link href="/login" style={{
            display: 'inline-block', padding: '0.875rem 2rem',
            background: 'linear-gradient(135deg, #ff3d3d, #cc2200)',
            borderRadius: '12px', color: '#fff', fontWeight: 800,
            textDecoration: 'none', fontSize: '0.95rem',
          }}>
            Go to Login
          </Link>
        </div>
      </div>
    )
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

            
          <p style={{ color: 'var(--text2)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
            Join the community and enjoy the top 1% of adult content for free.
          </p>
    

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
            Create account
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

          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Username */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text2)', marginBottom: '0.4rem',
                textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                required
                placeholder="your_username"
                maxLength={24}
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
              <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.3rem' }}>
                Letters, numbers & underscores only as this is public.
              </p>
            </div>

            {/* Email */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text2)', marginBottom: '0.4rem',
                textTransform: 'uppercase', letterSpacing: '0.06em',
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
              <label style={{
                display: 'block', fontSize: '0.8rem', fontWeight: 600,
                color: 'var(--text2)', marginBottom: '0.4rem',
                textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="Min. 8 characters"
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

              {/* Password strength bar */}
              {strength && (
                <div style={{ marginTop: '0.5rem' }}>
                  <div style={{
                    height: '3px', background: 'var(--surface2)',
                    borderRadius: '99px', overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: strength.width,
                      background: strength.color,
                      borderRadius: '99px',
                      transition: 'width 0.3s ease, background 0.3s ease',
                    }} />
                  </div>
                  <p style={{ fontSize: '0.72rem', color: strength.color, marginTop: '0.25rem', fontWeight: 600 }}>
                    {strength.label}
                  </p>
                </div>
              )}
            </div>

            {/* Terms */}
            <p style={{ fontSize: '0.75rem', color: 'var(--text2)', lineHeight: 1.6 }}>
              By creating an account you confirm you are 18+ and agree to our{' '}
              <Link href="/terms" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Terms of Service</Link>.
              All content on xPengu is consensual and legal.
            </p>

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
                boxShadow: loading ? 'none' : '0 8px 24px rgba(255,61,61,0.3)',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}
            >
              {loading ? (
                <span>Creating account...</span>
              ) : (
                <>
                  <UserPlus size={16} />
                  Create Account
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
          Already have an account?{' '}
          <Link href="/login" style={{
            color: 'var(--accent)', fontWeight: 700, textDecoration: 'none',
          }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
