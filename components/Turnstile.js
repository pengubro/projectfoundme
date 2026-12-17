'use client'
import { useEffect, useRef } from 'react'

// Cloudflare Turnstile widget. Gives the parent a one-time token through onToken.
// Bump resetKey after every submit attempt to get a fresh token.
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loader = null

function loadTurnstile() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SRC
      s.async = true
      s.defer = true
      s.onload = () => resolve(window.turnstile)
      s.onerror = () => { loader = null; reject(new Error('Turnstile failed to load')) }
      document.head.appendChild(s)
    })
  }
  return loader
}

export default function Turnstile({ onToken, resetKey = 0 }) {
  const boxRef = useRef(null)
  const widgetId = useRef(null)
  const cbRef = useRef(onToken)
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  useEffect(() => { cbRef.current = onToken })

  useEffect(() => {
    if (!siteKey) return undefined
    let dead = false
    loadTurnstile()
      .then((ts) => {
        if (dead || !boxRef.current) return
        widgetId.current = ts.render(boxRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (t) => cbRef.current && cbRef.current(t),
          'expired-callback': () => cbRef.current && cbRef.current(''),
          'error-callback': () => cbRef.current && cbRef.current(''),
        })
      })
      .catch(() => { if (cbRef.current) cbRef.current('') })
    return () => {
      dead = true
      if (widgetId.current != null && window.turnstile) {
        try { window.turnstile.remove(widgetId.current) } catch (e) {}
      }
      widgetId.current = null
    }
  }, [siteKey])

  useEffect(() => {
    if (!resetKey) return
    if (widgetId.current != null && window.turnstile) {
      try { window.turnstile.reset(widgetId.current) } catch (e) {}
    }
    if (cbRef.current) cbRef.current('')
  }, [resetKey])

  if (!siteKey) {
    return (
      <p style={{ fontSize: '0.78rem', color: '#ff6b6b', margin: '8px 0' }}>
        Spam check is not set up yet (missing site key).
      </p>
    )
  }
  return <div ref={boxRef} style={{ minHeight: 65, margin: '12px 0' }} />
}
