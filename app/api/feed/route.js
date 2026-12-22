import { NextResponse } from 'next/server'
import { loadFeed, loadCategories, loadPick } from '@/lib/feed'

// Public feed for the home page and the filter buttons.
// Visitors get a copy cached at Cloudflare's edge, so thousands of people
// cost about one database query per minute instead of one each.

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

  let payload
  let maxAge = '30'
  let sMaxAge = '60'
  if (kind === 'pick') {
    payload = await loadPick()
    maxAge = '300'
    sMaxAge = '600'
  } else if (kind === 'categories') {
    const r = await loadCategories()
    if (r.error) return NextResponse.json({ error: r.error }, { status: 500 })
    payload = { categories: r.categories.map(({ id, name, slug }) => ({ id, name, slug })) }
    if (r.categories.length === 0) {
      // never cache an empty list, so one bad moment can't hide the categories
      return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } })
    }
  } else {
    const r = await loadFeed(tab, category)
    if (r.error) return NextResponse.json({ error: r.error }, { status: 500 })
    payload = { videos: r.videos, count: r.count }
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
