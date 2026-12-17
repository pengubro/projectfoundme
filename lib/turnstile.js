// Server-side Turnstile check. Used by app/api/forms/route.js.
// Needs the TURNSTILE_SECRET_KEY secret in Cloudflare.
export async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return { ok: false, reason: 'not_configured' }
  if (!token || typeof token !== 'string' || token.length > 2048) {
    return { ok: false, reason: 'missing' }
  }
  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    })
    const out = await res.json()
    return out && out.success ? { ok: true, reason: '' } : { ok: false, reason: 'failed' }
  } catch (e) {
    return { ok: false, reason: 'network' }
  }
}
