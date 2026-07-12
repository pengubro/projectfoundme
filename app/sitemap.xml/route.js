import { createClient } from '@supabase/supabase-js'

const BASE_URL = 'https://xpengu.com'

// Static pages with their priorities and change frequencies
const STATIC_PAGES = [
  {
    url: '',
    changefreq: 'daily',
    priority: '1.0',
  },
  {
    url: '/premium',
    changefreq: 'monthly',
    priority: '0.9',
  },
  {
    url: '/donate',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    url: '/submit',
    changefreq: 'monthly',
    priority: '0.7',
  },
  {
    url: '/dmca',
    changefreq: 'yearly',
    priority: '0.5',
  },
  {
    url: '/terms',
    changefreq: 'yearly',
    priority: '0.4',
  },
  {
    url: '/privacy',
    changefreq: 'yearly',
    priority: '0.4',
  },
]

export const dynamic = 'force-dynamic'

export async function GET() {
  // Create a server-side Supabase client
  const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
)
    
  )

  // Fetch all approved video IDs and their update times
  const { data: videos } = await supabase
    .from('public_video_urls')
    .select('id, updated_at')
    .order('updated_at', { ascending: false })

  const videoPages = (videos || []).map(v => ({
    url: `/video/${v.id}`,
    changefreq: 'weekly',
    priority: '0.8',
    lastmod: v.updated_at
      ? new Date(v.updated_at).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  }))

  const today = new Date().toISOString().split('T')[0]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">

  ${STATIC_PAGES.map(page => `<url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n  ')}

  ${videoPages.map(page => `<url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n  ')}

</urlset>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  })
}
