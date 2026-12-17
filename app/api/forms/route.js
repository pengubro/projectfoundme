import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { verifyTurnstile } from '@/lib/turnstile'

// One door for every public form: feedback, DMCA, premium waitlist.
// 1) checks the Turnstile token, 2) checks lengths, 3) writes with the server key.
// The browser never writes to these tables directly (see forms-lock-inserts.sql).

const json = (body, status = 200) => NextResponse.json(body, { status })

// Returns the trimmed string, or null when it's missing (if required) or too long.
function field(v, max, required) {
  const s = typeof v === 'string' ? v.trim() : ''
  if (required && !s) return null
  if (s.length > max) return null
  return s
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/

function serverDb() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return null
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function sessionUser() {
  try {
    const store = await cookies()
    const sb = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { getAll: () => store.getAll(), setAll() {} } }
    )
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return { user: null, username: null }
    const { data: prof } = await sb.from('profiles').select('username').eq('id', user.id).single()
    return { user, username: prof?.username || null }
  } catch (e) {
    return { user: null, username: null }
  }
}

export async function POST(request) {
  const len = parseInt(request.headers.get('content-length') || '0', 10)
  if (len > 30000) return json({ error: 'That is too much text.' }, 413)

  let body
  try { body = await request.json() } catch (e) { return json({ error: 'Bad request.' }, 400) }
  if (!body || typeof body !== 'object') return json({ error: 'Bad request.' }, 400)

  const kind = body.kind
  if (!['feedback', 'dmca', 'waitlist'].includes(kind)) return json({ error: 'Bad request.' }, 400)

  const ip = request.headers.get('CF-Connecting-IP') || ''
  const check = await verifyTurnstile(body.token, ip)
  if (!check.ok) {
    if (check.reason === 'not_configured') {
      return json({ error: 'Spam check is not set up on the server yet (TURNSTILE_SECRET_KEY).' }, 503)
    }
    return json({ error: 'Spam check failed. Please try again.' }, 400)
  }

  const db = serverDb()
  if (!db) return json({ error: 'Server is not set up yet (SUPABASE_SERVICE_ROLE_KEY).' }, 503)

  if (kind === 'feedback') {
    const message = field(body.message, 2000, true)
    if (message === null) return json({ error: 'Message is required and must be under 2000 characters.' }, 400)
    const type = ['general', 'bug', 'suggestion', 'complaint'].includes(body.type) ? body.type : 'general'
    const { user, username } = await sessionUser()
    const { error } = await db.from('feedback').insert({
      user_id: user ? user.id : null,
      username,
      message,
      type,
    })
    if (error) return json({ error: 'Could not save. Please try again.' }, 500)
    return json({ ok: true })
  }

  if (kind === 'waitlist') {
    const email = field(body.email, 254, true)
    if (email === null || !EMAIL.test(email)) return json({ error: 'Please enter a valid email.' }, 400)
    const { error } = await db.from('premium_waitlist').insert({ email: email.toLowerCase() })
    if (error && error.code === '23505') return json({ ok: true, duplicate: true })
    if (error) return json({ error: 'Could not save. Please try again.' }, 500)
    return json({ ok: true })
  }

  // DMCA
  const name = field(body.name, 120, true)
  const email = field(body.email, 254, true)
  const company = field(body.company, 200, false)
  const country = field(body.country, 100, true)
  const infringingUrl = field(body.infringingUrl, 2000, true)
  const originalWork = field(body.originalWork, 3000, true)
  const originalUrl = field(body.originalUrl, 2000, false)
  const details = field(body.details, 4000, false)
  const signature = field(body.signature, 120, true)
  if ([name, email, company, country, infringingUrl, originalWork, originalUrl, details, signature].includes(null)) {
    return json({ error: 'One of the fields is empty or too long. Please check the form.' }, 400)
  }
  if (!EMAIL.test(email)) return json({ error: 'Please enter a valid email address.' }, 400)
  if (!(body.goodFaith === true && body.accurate === true && body.authorized === true && body.perjury === true)) {
    return json({ error: 'All declarations must be confirmed.' }, 400)
  }
  const { error } = await db.from('dmca_requests').insert({
    complainant_name: name,
    complainant_email: email,
    company: company || null,
    country,
    video_url: infringingUrl,
    original_work_description: originalWork,
    original_work_url: originalUrl || null,
    description: details || null,
    signature,
    status: 'open',
  })
  if (error) return json({ error: 'Could not save. Please email dmca@xpengu.com directly.' }, 500)
  return json({ ok: true })
}
