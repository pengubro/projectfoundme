'use client'

// Last-resort page if even the layout crashes. Plain on purpose: no dependencies.
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#0a0a0a', color: '#f4f4f2', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', textAlign: 'center', padding: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', marginBottom: '0.6rem' }}>Something broke on our side.</h1>
          <p style={{ color: '#9d9d9a', marginBottom: '1.4rem' }}>Please try again in a moment.</p>
          <button onClick={() => reset()} style={{ padding: '0.8rem 1.6rem', background: 'var(--accent-fill)', color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
