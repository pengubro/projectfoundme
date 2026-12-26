import { createClient } from '@supabase/supabase-js'

// Served at https://xpengu.com/sitemap.xml
// Built fresh on every request, so new videos show up without a redeploy.
export const dynamic = 'force-dynamic'

const BASE = 'https://xpengu.com'

export default async function sitemap() {
  const now = new Date()
  const pages = [
    { path: '', priority: 1.0, changeFrequency: 'daily' },
    { path: '/premium', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/donate', priority: 0.3, changeFrequency: 'monthly' },
    { path: '/about', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/compliance', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
    { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
    { path: '/dmca', priority: 0.2, changeFrequency: 'yearly' },
  ].map((p) => ({
    url: BASE + p.path,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))

  let videos = []
  let categories = []
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    )
    const { data } = await supabase
      .from('videos')
      .select('id, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(5000)
    const { data: cats } = await supabase.from('categories').select('slug')
    categories = (cats || []).filter(c => c.slug).map((c) => ({
      url: `${BASE}/category/${c.slug}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    }))
    videos = (data || []).map((v) => ({
      url: `${BASE}/video/${v.id}`,
      lastModified: (() => { const d = v.created_at ? new Date(v.created_at) : null; return d && !isNaN(d.getTime()) ? d : now })(),
      changeFrequency: 'weekly',
      priority: 0.7,
    }))
  } catch (e) {
    // if the database hiccups, still serve the static pages
  }

  return [...pages, ...categories, ...videos]
}
