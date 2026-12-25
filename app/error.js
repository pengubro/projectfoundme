'use client'

// Shown when a page crashes. The visitor can retry without losing the site.
import { useEffect } from 'react'

export default function Error({ error, reset }) {
  useEffect(() => { console.error('xPengu page error:', error) }, [error])
  return (
    <main style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--background)' }}>
      <div style={{ maxWidth: '460px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text)', marginBottom: '0.6rem' }}>Something broke on our side.</h1>
        <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1.4rem' }}>
          It is not you. Try again, and if it keeps happening, tell us on the feedback form at the bottom of the home page.
        </p>
        <button onClick={() => reset()} style={{ padding: '0.8rem 1.6rem', background: 'var(--accent-fill)', color: '#fff', border: 'none', borderRadius: '2px', fontWeight: 800, cursor: 'pointer' }}>
          Try again
        </button>
        {error && (error.message || error.digest) && (
          <p style={{ marginTop: '1.4rem', fontSize: '0.72rem', color: 'var(--text2)', wordBreak: 'break-word' }}>
            Details for support: {String(error.message || '').slice(0, 160)} {error.digest ? `(code ${error.digest})` : ''}
          </p>
        )}
      </div>
    </main>
  )
}
