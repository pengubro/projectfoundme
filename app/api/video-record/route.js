import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'

// Saves the private source + consent record for a video the signed-in user just uploaded.
// Writes with the server key, so contributors never get any access to the records table.

const TYPES = ['original', 'licensed', 'contributor', 'other']
const json = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request) {
  try {
    const store = await cookies()
    const sb = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { getAll: () => store.getAll(), setAll() {} } }
    )
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return json({ error: 'Please sign in.' }, 401)

    let body
    try { body = await request.json() } catch (e) { return json({ error: 'Bad request.' }, 400) }
    const fileUrl = body && typeof body.file_url === 'string' ? body.file_url : ''
    const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '').replace(/\/$/, '')
    if (!fileUrl || (base && !fileUrl.startsWith(base + '/'))) return json({ error: 'Bad file address.' }, 400)
    if (body.performers_verified !== true) return json({ error: 'The age and consent confirmation is required.' }, 400)

    const type = TYPES.includes(body.source_type) ? body.source_type : 'other'
    const notes = typeof body.source_notes === 'string' ? body.source_notes.trim().slice(0, 500) : ''

    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) return json({ error: 'Server is not set up yet (SUPABASE_SERVICE_ROLE_KEY).' }, 503)
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })

    // the video row this user just created for that file
    const { data: rows } = await db.from('videos').select('id').eq('file_url', fileUrl).eq('submitted_by', user.id)
      .order('created_at', { ascending: false }).limit(1)
    if (!rows || !rows[0]) return json({ error: 'Video not found.' }, 404)

    const { error } = await db.from('video_records').upsert({
      video_id: rows[0].id,
      source_type: type,
      source_notes: notes,
      performers_verified: true,
      confirmed_at: new Date().toISOString(),
      confirmed_by: user.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'video_id' })
    if (error) return json({ error: 'Could not save the record.' }, 500)
    return json({ ok: true })
  } catch (e) {
    return json({ error: 'Something went wrong.' }, 500)
  }
}
