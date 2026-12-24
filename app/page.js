import HomeClient from './Homeclient.js'
import Link from 'next/link'
import { getHomeData } from '@/lib/feed'
import { getAdConfig } from '@/lib/ads'

const TITLE = 'xPengu | The Top 1% of Adult Videos, Human-Curated'
const DESC = 'xPengu is a human-curated adult video site. A real person picks every video, and only the top 1% make it in. Free to watch.'

export const metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: {
    canonical: 'https://xpengu.com',
    languages: { en: 'https://xpengu.com', 'x-default': 'https://xpengu.com' },
  },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: 'https://xpengu.com',
    images: [{ url: '/og-image.jpg', width: 1600, height: 840, alt: 'xPengu: the top 1% of adult content, picked by humans' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESC,
    images: ['/og-image.jpg'],
  },
}

// Rendered fresh on each request (the data itself is cached for 60 s at the edge),
// so a new video shows up within a minute and never waits for a redeploy.
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  // First page of videos arrives inside the HTML, so visitors, Google and AI
  // crawlers all see real content immediately. If the database is down the
  // page still loads and the client fetches the feed itself.
  let initial = null
  try { initial = await getHomeData() } catch (e) { initial = null }
  const ads = await getAdConfig()

  return (
    <>
      <HomeClient initial={initial} ads={ads} />
      {initial && initial.categories.length > 0 && (
        <nav aria-label="Browse by category" style={{ maxWidth: '1280px', margin: '0 auto', padding: '8px 16px 48px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--text)', marginBottom: '12px' }}>
            Browse by category
          </h2>
          <ul style={{ listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px 18px', padding: 0 }}>
            {initial.categories.map(c => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} style={{ color: 'var(--text2)', fontSize: '14px', textDecoration: 'none' }}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  )
}
