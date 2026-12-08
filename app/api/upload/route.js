import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// The browser uploads straight to R2 using a short-lived signed link.
// This route only checks who you are and hands out that link, so the big
// video file never passes through the server (that was the 49% freeze).

const R2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT, // https://<account-id>.r2.cloudflarestorage.com  (no bucket name)
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
  // Newer SDK versions add checksum headers that R2 rejects on signed links
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
})

const LIMITS = {
  videos: { prefix: 'video/', max: 2 * 1024 * 1024 * 1024 },
  thumbnails: { prefix: 'image/', max: 10 * 1024 * 1024 },
}

export async function POST(request) {
  try {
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
      .from('profiles').select('is_banned').eq('id', user.id).single()
    if (profile?.is_banned) {
      return NextResponse.json({ error: 'Your account cannot upload.' }, { status: 403 })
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

    const uploadUrl = await getSignedUrl(
      R2,
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 3600 }
    )

    const publicUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${key}`
    return NextResponse.json({ uploadUrl, publicUrl, key })
  } catch (err) {
    console.error('Upload sign error:', err)
    return NextResponse.json({ error: 'Could not start upload.' }, { status: 500 })
  }
}
