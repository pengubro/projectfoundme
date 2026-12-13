'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Eye, EyeOff, KeyRound } from 'lucide-react'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setError(
        error.message.toLowerCase().includes('session')
          ? 'This reset link expired. Request a new one from the Forgot password page.'
          : error.message
      )
      setLoading(false)
      return
    }

    // Already signed in by the link, so go straight home
    window.location.assign('/')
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
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text)', marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
            Set a new password
          </h1>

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
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'} value={password}
                onChange={e => setPassword(e.target.value)} required minLength={8}
                placeholder="New password (8+ characters)"
                style={{
                  width: '100%', padding: '0.75rem 3rem 0.75rem 1rem', background: 'var(--surface2)',
                  border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px',
                  color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.5)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
              />
              <button
                type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                style={{
                  position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)',
                  padding: '0.25rem', display: 'flex', alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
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
              <KeyRound size={16} />
              {loading ? 'Saving...' : 'Save password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
