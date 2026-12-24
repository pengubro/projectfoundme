'use client'
import { useEffect, useRef, useState } from 'react'

// One ad position. Space is reserved up front (no layout jump), the ad is only
// requested when it is about to scroll into view, and the ad code runs inside a
// sandboxed frame so it can never touch xPengu's cookies or login.
// Not shown: before the visitor passes the age gate, to admins, or in regions
// where ads are switched off (the server decides that last one).

function AdFrame({ slot, w, h }) {
  const boxRef = useRef(null)
  const [near, setNear] = useState(false)
  const [verified, setVerified] = useState(false)
  const [ad, setAd] = useState(undefined) // undefined = not asked yet, null = none

  useEffect(() => {
    let stop = false
    const check = () => {
      try {
        if (localStorage.getItem('xp_no_ads')) { setAd(null); return true }
        if (localStorage.getItem('xpengu_age_verified')) { setVerified(true); return true }
      } catch (e) {}
      return false
    }
    if (check()) return undefined
    const t = setInterval(() => { if (stop || check()) clearInterval(t) }, 700)
    return () => { stop = true; clearInterval(t) }
  }, [])

  useEffect(() => {
    const el = boxRef.current
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return undefined }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); obs.disconnect() } }, { rootMargin: '300px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!near || !verified || ad !== undefined) return
    let cancelled = false
    fetch(`/api/ads?slot=${encodeURIComponent(slot)}`)
      .then(r => r.json())
      .then(j => { if (!cancelled) setAd(j && j.html ? j : null) })
      .catch(() => { if (!cancelled) setAd(null) })
    return () => { cancelled = true }
  }, [near, verified, ad, slot])

  if (ad === null) return null // nothing to show: take no space

  const doc = ad
    ? `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}</style></head><body>${ad.html}</body></html>`
    : ''

  return (
    <div ref={boxRef} style={{ width: w, maxWidth: '100%', margin: '18px auto', textAlign: 'center' }}>
      <div style={{ fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text2)', marginBottom: '4px' }}>Advertisement</div>
      <div style={{ width: '100%', height: h, background: 'var(--surface)', overflow: 'hidden' }}>
        {ad && (
          <iframe
            title="Advertisement"
            srcDoc={doc}
            width={w}
            height={h}
            loading="lazy"
            scrolling="no"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="origin"
            style={{ border: 0, display: 'block', width: '100%', height: '100%' }}
          />
        )}
      </div>
    </div>
  )
}

// name: e.g. "home_inline". It looks for name_desktop and name_mobile in config.
export default function AdSlot({ name, config }) {
  if (!config) return null
  const d = config[`${name}_desktop`]
  const m = config[`${name}_mobile`]
  if (!d && !m) return null
  return (
    <>
      {d && <div className="ad-desktop"><AdFrame slot={`${name}_desktop`} w={d.w} h={d.h} /></div>}
      {m && <div className="ad-mobile"><AdFrame slot={`${name}_mobile`} w={m.w} h={m.h} /></div>}
      <style>{`
        .ad-mobile{display:none}
        @media(max-width:767px){.ad-desktop{display:none}.ad-mobile{display:block}}
      `}</style>
    </>
  )
}
