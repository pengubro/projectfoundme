import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'

// Counts a view on the server: one per visitor per video per 6 hours.
// The browser can no longer write to video_views directly, so nobody can
// inflate the numbers by hammering the database from the console.
// Needs the SUPABASE_SERVICE_ROLE_KEY secret (the same one /api/forms uses).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SIX_HOURS = 6 * 60 * 60
const json = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request) {
  try {
    let body
    try { body = await request.json() } catch (e) { return json({ error: 'Bad request.' }, 400) }
    const videoId = body && body.video_id
    if (typeof videoId !== 'string' || !UUID.test(videoId)) return json({ error: 'Bad request.' }, 400)

    // Only accept calls that come from our own pages
    const origin = request.headers.get('origin')
    const host = request.headers.get('host')
    if (origin) {
      try { if (new URL(origin).host !== host) return json({ error: 'Not allowed.' }, 403) } catch (e) { return json({ error: 'Not allowed.' }, 403) }
    }

    // Same visitor + same video inside 6 hours = already counted
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || ''
    const ua = (request.headers.get('user-agent') || '').slice(0, 80)
    const edge = typeof caches !== 'undefined' && caches.default ? caches.default : null
    const key = new Request(`https://cache.xpengu.internal/view/${videoId}/${encodeURIComponent(ip + '|' + ua)}`)
    if (edge && ip) {
      try { if (await edge.match(key)) return json({ ok: true, counted: false }) } catch (e) {}
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceKey) return json({ ok: true, counted: false }) // not set up yet: skip quietly, never break playback

    // Is a signed-in user watching? (optional, only used to link the view to them)
    let userId = null
    try {
      const store = await cookies()
      const sb = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        { cookies: { getAll: () => store.getAll(), setAll() {} } }
      )
      const { data: { user } } = await sb.auth.getUser()
      if (user) userId = user.id
    } catch (e) {}

    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { error } = await db.from('video_views').insert({ video_id: videoId, user_id: userId })
    if (error) return json({ ok: true, counted: false })
    try { await db.rpc('bump_view_daily', { p_video: videoId }) } catch (e) {} // powers the admin Insights tab

    if (edge && ip) {
      try {
        await edge.put(key, new Response('1', { headers: { 'Cache-Control': `public, max-age=${SIX_HOURS}` } }))
      } catch (e) {}
    }
    return json({ ok: true, counted: true })
  } catch (e) {
    return json({ ok: true, counted: false })
  }
}
