import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// Admin only: deletes a video for good (database row + the files in R2).
// The database row goes first, so nothing is left showing on the site.
// Signing is done by hand, same as the upload route, so no extra package is needed.

const enc = new TextEncoder()
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const hmac = async (key, msg) => {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))
}
const uri = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())

async function presign({ method, host, path, region, accessKeyId, secretAccessKey, expires = 300, now = new Date(), service = 's3' }) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const date = amzDate.slice(0, 8)
  const scope = `${date}/${region}/${service}/aws4_request`
  const q = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host',
  }
  const query = Object.keys(q).sort().map((k) => `${uri(k)}=${uri(q[k])}`).join('&')
  const canonical = `${method}\n${path}\n${query}\nhost:${host}\n\nhost\nUNSIGNED-PAYLOAD`
  const sts = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${await sha(canonical)}`
  let k = await hmac(enc.encode('AWS4' + secretAccessKey), date)
  k = await hmac(k, region); k = await hmac(k, service); k = await hmac(k, 'aws4_request')
  return `${query}&X-Amz-Signature=${hex(await hmac(k, sts))}`
}

const json = (body, status = 200) => NextResponse.json(body, { status })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Every link in the row that points at our own R2 bucket becomes a file key
function r2Keys(video, base) {
  const urls = []
  for (const k of ['video_url', 'thumbnail_url', 'preview_url']) if (typeof video[k] === 'string') urls.push(video[k])
  if (Array.isArray(video.renditions)) {
    for (const r of video.renditions) {
      if (r && typeof r === 'object') for (const v of Object.values(r)) if (typeof v === 'string' && v.startsWith('http')) urls.push(v)
    }
  }
  const keys = new Set()
  for (const u of urls) {
    if (!base || !u.startsWith(base + '/')) continue
    const key = decodeURIComponent(u.slice(base.length + 1).split('?')[0])
    if (key && !key.includes('..') && !key.startsWith('/')) keys.add(key)
  }
  return [...keys]
}

export async function POST(request) {
  try {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { getAll: () => cookieStore.getAll(), setAll() {} } }
    )
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return json({ error: 'Please sign in.' }, 401)
    const { data: me } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
    if (!me?.is_admin) return json({ error: 'Admins only.' }, 403)

    let body
    try { body = await request.json() } catch (e) { return json({ error: 'Bad request.' }, 400) }
    const id = body && body.id
    if (typeof id !== 'string' || !UUID.test(id)) return json({ error: 'Bad video id.' }, 400)

    const { data: video } = await supabase.from('videos').select('*').eq('id', id).single()
    if (!video) return json({ error: 'Video not found.' }, 404)

    const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '').replace(/\/$/, '')
    const keys = r2Keys(video, base)

    // 1. database row first
    const { error: delError } = await supabase.from('videos').delete().eq('id', id)
    if (delError) {
      return json({ error: `Could not delete: ${delError.message}. You can set the video to "rejected" instead to hide it.` }, 409)
    }

    // 2. then the files (best effort, the row is already gone)
    let removed = 0
    let failed = 0
    const endpoint = (process.env.R2_ENDPOINT || '').replace(/\/$/, '')
    if (endpoint && process.env.R2_BUCKET_NAME && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY) {
      for (const key of keys) {
        try {
          const path = `/${process.env.R2_BUCKET_NAME}/${key.split('/').map(uri).join('/')}`
          const query = await presign({
            method: 'DELETE',
            host: new URL(endpoint).host,
            path,
            region: 'auto',
            accessKeyId: process.env.R2_ACCESS_KEY_ID,
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
          })
          const res = await fetch(`${endpoint}${path}?${query}`, { method: 'DELETE' })
          if (res.ok || res.status === 404) removed++
          else failed++
        } catch (e) {
          failed++
        }
      }
    } else {
      failed = keys.length
    }

    return json({ ok: true, removed, failed })
  } catch (err) {
    console.error('admin-video error:', err)
    return json({ error: 'Something went wrong.' }, 500)
  }
}
