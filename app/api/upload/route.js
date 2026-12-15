import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// The browser uploads straight to R2 using a short-lived signed link.
// This route only checks who you are and hands out that link, so the big
// video file never passes through the server (that was the 49% freeze).

// Signing is done by hand below so no new npm package is needed.
const enc = new TextEncoder()
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const hmac = async (key, msg) => {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))
}
const uri = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())

async function presign({ method, host, path, region, accessKeyId, secretAccessKey, expires = 3600, now = new Date(), service = 's3' }) {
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

const LIMITS = {
  videos: { prefix: 'video/', max: 2 * 1024 * 1024 * 1024 },
  thumbnails: { prefix: 'image/', max: 10 * 1024 * 1024 },
}

export async function POST(request) {
  try {
    // Tell us exactly which setting is missing instead of a blank 500
    // Public vars are baked in at build time, so they must be written out literally here
    const checks = {
      R2_ENDPOINT: process.env.R2_ENDPOINT,
      R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
      R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
      R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
      NEXT_PUBLIC_R2_PUBLIC_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
    const missing = Object.keys(checks).filter((k) => !checks[k])
    if (missing.length) {
      return NextResponse.json({ error: `Server is missing: ${missing.join(', ')}` }, { status: 500 })
    }

    // 1. Must be signed in
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { getAll: () => cookieStore.getAll(), setAll() {} } }
    )
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Please sign in to upload.' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles').select('is_banned, is_admin').eq('id', user.id).single()
    if (profile?.is_banned) {
      return NextResponse.json({ error: 'Your account cannot upload.' }, { status: 403 })
    }

    // Uploads are admin-only for now. User uploads of adult content need age and consent checks first.
    // To open them later, add ALLOW_USER_UPLOADS=true as a variable in Cloudflare.
    if (!profile?.is_admin && process.env.ALLOW_USER_UPLOADS !== 'true') {
      return NextResponse.json({ error: 'Uploads are invite-only for now.' }, { status: 403 })
    }

    // 2. Validate what they want to upload
    const { filename, contentType, size, folder } = await request.json()
    const rule = LIMITS[folder]
    if (!rule) return NextResponse.json({ error: 'Invalid upload type.' }, { status: 400 })
    if (!contentType?.startsWith(rule.prefix)) {
      return NextResponse.json({ error: 'That file type is not allowed.' }, { status: 400 })
    }
    if (!size || size > rule.max) {
      return NextResponse.json({ error: 'File is too large.' }, { status: 400 })
    }

    // 3. Sign a one hour upload link
    const safeName = String(filename || 'file').replace(/[^a-zA-Z0-9.-]/g, '_')
    const key = `${folder}/${user.id}/${Date.now()}_${safeName}`

    const endpoint = process.env.R2_ENDPOINT.replace(/\/$/, '')
    const path = `/${process.env.R2_BUCKET_NAME}/${key.split('/').map(uri).join('/')}`
    const query = await presign({
      method: 'PUT',
      host: new URL(endpoint).host,
      path,
      region: 'auto',
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    })
    const uploadUrl = `${endpoint}${path}?${query}`

    const publicUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${key}`
    return NextResponse.json({ uploadUrl, publicUrl, key })
  } catch (err) {
    console.error('Upload sign error:', err)
    return NextResponse.json({ error: `Could not start upload: ${err?.message || 'unknown error'}` }, { status: 500 })
  }
}
