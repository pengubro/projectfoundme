import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Public feed for the home page.
// Visitors get a copy cached at Cloudflare's edge, so thousands of people
// cost about one database query per minute instead of one each.

const BASE = `
  id, title, thumbnail_url, duration_seconds, view_count,
  like_count, is_premium_only, is_admin_curated, created_at,
  categories ( name )
`
// renditions and preview_url exist once view-quality.sql has been run
const SELECT_CURATED = BASE.replace('created_at,', 'created_at, curation_score, curation_note,')
const SELECT_NEW = BASE.replace('created_at,', 'created_at, curation_score, curation_note, renditions, preview_url,')

export async function GET(request) {
  const url = new URL(request.url)
  const kindRaw = url.searchParams.get('kind')
  const kind = ['categories', 'pick'].includes(kindRaw) ? kindRaw : 'videos'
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
  let maxAge = '30'
  let sMaxAge = '60'
  if (kind === 'pick') {
    // Tonight's Pick: the highest-scored videos rotate by day, so it changes every night
    const PICK_FULL = 'id, title, thumbnail_url, duration_seconds, view_count, curation_score, curation_note, is_premium_only, categories ( name )'
    const PICK_BASE = 'id, title, thumbnail_url, duration_seconds, view_count, is_premium_only, categories ( name )'
    let rows = null
    for (const [select, byScore] of [[PICK_FULL, true], [PICK_BASE, false]]) {
      let q = supabase.from('videos').select(select).eq('status', 'approved')
      q = byScore ? q.order('curation_score', { ascending: false, nullsFirst: false }) : q.order('view_count', { ascending: false })
      const r = await q.limit(7)
      if (!r.error) { rows = r.data; break }
    }
    const list = rows || []
    const day = Math.floor(Date.now() / 86400000)
    payload = { pick: list.length ? list[day % list.length] : null }
    maxAge = '300'
    sMaxAge = '600'
  } else if (kind === 'categories') {
    const { data, error } = await supabase.from('categories').select('*')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const list = (data || []).slice().sort((a, b) =>
      ((a.display_order ?? 9999) - (b.display_order ?? 9999)) || String(a.name).localeCompare(String(b.name)))
    payload = { categories: list.map(c => ({ id: c.id, name: c.name, slug: c.slug })) }
    if (list.length === 0) {
      // never cache an empty list, so one bad moment can't hide the categories
      return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
    }
  } else {
    const run = async (select) => {
      let query = supabase.from('videos').select(select, { count: 'exact' }).eq('status', 'approved')
      if (category) query = query.eq('category_id', category)
      if (tab === 'Trending' || tab === 'Most Viewed') {
        query = query.order('view_count', { ascending: false })
      } else if (tab === 'Premium') {
        query = query.eq('is_premium_only', true).order('created_at', { ascending: false })
      } else {
        query = query.order('created_at', { ascending: false })
      }
      return query.limit(30)
    }

    // Try the richest set of columns first and fall back if a column doesn't exist yet
    let data, count, error
    for (const select of [SELECT_NEW, SELECT_CURATED, BASE]) {
      ;({ data, count, error } = await run(select))
      if (!error) break
    }
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    payload = { videos: data || [], count: count || 0 }
  }

  const res = new NextResponse(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=300`,
    },
  })
  if (cache) await cache.put(cacheKey, res.clone())
  return res
}
