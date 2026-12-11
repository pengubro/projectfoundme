import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Public feed for the home page.
// Visitors get a copy cached at Cloudflare's edge, so thousands of people
// cost about one database query per minute instead of one each.

const SELECT = `
  id, title, thumbnail_url, duration_seconds, view_count,
  like_count, is_premium_only, is_admin_curated, created_at,
  categories ( name )
`

export async function GET(request) {
  const url = new URL(request.url)
  const kind = url.searchParams.get('kind') === 'categories' ? 'categories' : 'videos'
  const tabRaw = url.searchParams.get('tab') || 'New'
  const tab = ['Trending', 'Most Viewed', 'New', 'Premium'].includes(tabRaw) ? tabRaw : 'New'
  const catRaw = url.searchParams.get('category') || ''
  const category = /^[A-Za-z0-9-]{1,64}$/.test(catRaw) ? catRaw : ''

  // Same address = same cache entry
  const cacheUrl = `${url.origin}/api/feed?kind=${kind}&tab=${encodeURIComponent(tab)}&category=${category}`
  const cache = typeof caches !== 'undefined' ? caches.default : null
  const cacheKey = new Request(cacheUrl)

  if (cache) {
    const hit = await cache.match(cacheKey)
    if (hit) return hit
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )

  let payload
  if (kind === 'categories') {
    const { data, error } = await supabase
      .from('categories').select('id, name, slug').order('display_order', { ascending: true })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    payload = { categories: data || [] }
  } else {
    let query = supabase.from('videos').select(SELECT, { count: 'exact' }).eq('status', 'approved')
    if (category) query = query.eq('category_id', category)

    if (tab === 'Trending' || tab === 'Most Viewed') {
      query = query.order('view_count', { ascending: false })
    } else if (tab === 'Premium') {
      query = query.eq('is_premium_only', true).order('created_at', { ascending: false })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    const { data, count, error } = await query.limit(30)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    payload = { videos: data || [], count: count || 0 }
  }

  const res = new NextResponse(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
    },
  })
  if (cache) await cache.put(cacheKey, res.clone())
  return res
}
