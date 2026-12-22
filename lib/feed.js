// Server-side data for public pages (home, categories, video pages, feed API).
// One place for the queries, plus a small cache so thousands of visitors
// cost about one database query per minute instead of one each.

import { createClient } from '@supabase/supabase-js'

export function publicDb() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}

// ── tiny cache: Cloudflare's edge cache in production, memory in local dev ──
const mem = new Map()
export async function cached(key, ttlSeconds, fn) {
  const edge = typeof caches !== 'undefined' && caches.default ? caches.default : null
  const req = edge ? new Request(`https://cache.xpengu.internal/${encodeURIComponent(key)}`) : null
  if (edge) {
    try {
      const hit = await edge.match(req)
      if (hit) return await hit.json()
    } catch (e) {}
  } else {
    const m = mem.get(key)
    if (m && m.exp > Date.now()) return m.val
  }
  const val = await fn()
  const worthCaching = val != null && !(Array.isArray(val) && val.length === 0)
  if (worthCaching) {
    if (edge) {
      try {
        await edge.put(req, new Response(JSON.stringify(val), {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttlSeconds}` },
        }))
      } catch (e) {}
    } else {
      mem.set(key, { val, exp: Date.now() + ttlSeconds * 1000 })
    }
  }
  return val
}

const BASE = `
  id, title, thumbnail_url, duration_seconds, view_count,
  like_count, is_premium_only, is_admin_curated, created_at,
  categories ( name )
`
// renditions and preview_url exist once view-quality.sql has been run
const SELECT_CURATED = BASE.replace('created_at,', 'created_at, curation_score, curation_note,')
const SELECT_NEW = BASE.replace('created_at,', 'created_at, curation_score, curation_note, renditions, preview_url,')

export async function loadFeed(tab = 'New', category = '') {
  const supabase = publicDb()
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
  let data, count, error
  for (const select of [SELECT_NEW, SELECT_CURATED, BASE]) {
    ;({ data, count, error } = await run(select))
    if (!error) break
  }
  if (error) return { error: error.message }
  return { videos: data || [], count: count || 0 }
}

export async function loadCategories() {
  const { data, error } = await publicDb().from('categories').select('*')
  if (error) return { error: error.message }
  const list = (data || []).slice().sort((a, b) =>
    ((a.display_order ?? 9999) - (b.display_order ?? 9999)) || String(a.name).localeCompare(String(b.name)))
  return { categories: list.map(c => ({ id: c.id, name: c.name, slug: c.slug, description: c.description || '' })) }
}

export async function loadPick() {
  const supabase = publicDb()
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
  return { pick: list.length ? list[day % list.length] : null }
}

// Search titles and descriptions. Two separate queries merged in code, so
// nothing the visitor types is ever pasted into a filter expression.
export function cleanQuery(raw) {
  return String(raw || '').replace(/[\u0000-\u001f%_\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
}

export function searchVideos(q) {
  const term = cleanQuery(q)
  if (term.length < 2) return Promise.resolve({ term, videos: [], categories: [] })
  return cached(`search:${term.toLowerCase()}`, 60, async () => {
    const supabase = publicDb()
    const select = 'id, title, thumbnail_url, duration_seconds, view_count, like_count, is_premium_only, is_admin_curated, created_at, curation_score, curation_note, categories ( name )'
    const pattern = `%${term}%`
    const [byTitle, byDesc, cats] = await Promise.all([
      supabase.from('videos').select(select).eq('status', 'approved').ilike('title', pattern).order('view_count', { ascending: false }).limit(40),
      supabase.from('videos').select(select).eq('status', 'approved').ilike('description', pattern).order('view_count', { ascending: false }).limit(40),
      loadCategories(),
    ])
    const seen = new Set()
    const videos = []
    for (const v of [...(byTitle.data || []), ...(byDesc.data || [])]) {
      if (!seen.has(v.id)) { seen.add(v.id); videos.push(v) }
    }
    const t = term.toLowerCase()
    const categories = (cats.categories || []).filter(c => c.name.toLowerCase().includes(t)).slice(0, 4)
    return { term, videos: videos.slice(0, 40), categories }
  })
}

// Remember what people search for (just the words) so you can see what to upload next.
export async function logSearch(term, results) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
    await db.rpc('log_search', { p_term: term, p_results: results })
  } catch (e) {}
}

// Everything the home page needs for its first paint
export function getHomeData() {
  return cached('home:v1', 60, async () => {
    const [feed, cats, pick] = await Promise.all([loadFeed('New', ''), loadCategories(), loadPick()])
    if (feed.error) return null
    return {
      videos: feed.videos,
      count: feed.count,
      categories: cats.categories || [],
      pick: pick.pick || null,
    }
  })
}

export function getCategoryPage(slug) {
  return cached(`cat:${slug}`, 120, async () => {
    const cats = await loadCategories()
    const category = (cats.categories || []).find(c => c.slug === slug)
    if (!category) return null
    const feed = await loadFeed('New', category.id)
    if (feed.error) return null
    return { category, videos: feed.videos, count: feed.count, categories: cats.categories }
  })
}

// One video, plus related videos from the same category when possible.
// Premium-only videos are invisible to the public query, so they return null
// and the page falls back to the signed-in client flow.
export function getVideoPage(id) {
  return cached(`video:${id}`, 60, async () => {
    const supabase = publicDb()
    const { data: v } = await supabase
      .from('videos')
      .select(`
        id, title, description, video_url, file_url, thumbnail_url,
        duration_seconds, view_count, like_count, is_premium_only,
        is_admin_curated, created_at, curation_score, curation_note, category_id,
        categories ( name, slug )
      `)
      .eq('id', id)
      .eq('status', 'approved')
      .single()
    if (!v) return null
    try {
      const { data: extra } = await supabase.from('videos').select('renditions, preview_url').eq('id', v.id).single()
      if (extra) Object.assign(v, extra)
    } catch (e) {}

    const relSelect = 'id, title, thumbnail_url, duration_seconds, view_count, is_premium_only, categories ( name )'
    let related = []
    if (v.category_id) {
      const r = await supabase.from('videos').select(relSelect)
        .eq('status', 'approved').eq('category_id', v.category_id).neq('id', v.id)
        .order('view_count', { ascending: false }).limit(8)
      related = r.data || []
    }
    if (related.length < 8) {
      const have = new Set([v.id, ...related.map(x => x.id)])
      const r = await supabase.from('videos').select(relSelect)
        .eq('status', 'approved').neq('id', v.id)
        .order('view_count', { ascending: false }).limit(12)
      for (const x of (r.data || [])) { if (!have.has(x.id) && related.length < 8) related.push(x) }
    }
    return { video: v, related }
  })
}
