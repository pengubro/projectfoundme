import Link from 'next/link'
import VideoCard from '@/components/Videocard'
import { after } from 'next/server'
import { headers } from 'next/headers'
import { searchVideos, getHomeData, cleanQuery, logSearch } from '@/lib/feed'

// Results are for people, not for Google: no index, but links are followed.
export const dynamic = 'force-dynamic'
export async function generateMetadata({ searchParams }) {
  const sp = await searchParams
  const q = cleanQuery(sp && sp.q)
  return {
    title: q ? `Search: ${q}` : 'Search',
    description: 'Search the xPengu library of hand-picked adult videos.',
    robots: { index: false, follow: true },
    alternates: { canonical: 'https://xpengu.com/search' },
  }
}

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams
  const q = cleanQuery(sp && sp.q)
  let result = { term: q, videos: [], categories: [] }
  let browse = []
  if (q.length >= 2) {
    try { result = await searchVideos(q) } catch (e) {}
    // log it after the page has been sent, and skip crawlers
    try {
      const ua = (await headers()).get('user-agent') || ''
      if (!/bot|crawl|spider|slurp|preview|lighthouse/i.test(ua)) {
        const count = result.videos.length
        try { after(() => logSearch(q, count)) } catch (e) { logSearch(q, count) }
      }
    } catch (e) {}
  }
  if (result.videos.length === 0) {
    try { const home = await getHomeData(); browse = (home && home.categories) || [] } catch (e) {}
  }
  const { videos, categories } = result

  return (
    <main style={{ background: 'var(--background)', minHeight: '70vh' }}>
      <div className="max-w-7xl mx-auto px-4" style={{ paddingTop: '32px', paddingBottom: '56px' }}>
        <form action="/search" method="get" role="search" style={{ display: 'flex', gap: '8px', maxWidth: '560px', marginBottom: '22px' }}>
          <label htmlFor="q" className="sr-only">Search videos</label>
          <input
            id="q" name="q" type="search" defaultValue={q} maxLength={60} autoComplete="off"
            placeholder="Search videos"
            style={{ flex: 1, padding: '11px 14px', background: 'var(--surface)', border: '1px solid var(--surface2)', borderRadius: '2px', color: 'var(--text)', fontSize: '15px', outline: 'none' }}
          />
          <button type="submit" style={{ padding: '11px 20px', background: 'var(--accent-fill)', color: '#fff', border: 'none', borderRadius: '2px', fontWeight: 800, cursor: 'pointer' }}>
            Search
          </button>
        </form>

        {q.length < 2 ? (
          <p style={{ color: 'var(--text2)' }}>Type at least two letters to search titles and descriptions.</p>
        ) : (
          <>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--text)', marginBottom: '6px' }}>
              {videos.length > 0 ? `${videos.length}${videos.length === 40 ? '+' : ''} ${videos.length === 1 ? 'result' : 'results'} for “${q}”` : `Nothing for “${q}”`}
            </h1>

            {categories.length > 0 && (
              <p style={{ color: 'var(--text2)', fontSize: '14px', margin: '0 0 18px' }}>
                Browse the category:{' '}
                {categories.map((c, i) => (
                  <span key={c.id}>{i > 0 && ', '}<Link href={`/category/${c.slug}`} style={{ color: 'var(--accent)' }}>{c.name}</Link></span>
                ))}
              </p>
            )}

            {videos.length === 0 ? (
              <div style={{ marginTop: '14px' }}>
                <p style={{ color: 'var(--text2)', lineHeight: 1.7, maxWidth: '520px' }}>
                  No luck. Try fewer or simpler words, or check the spelling. Or skip the search and pick a category:
                </p>
                <ul style={{ listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px', padding: 0, marginTop: '14px' }}>
                  {browse.map(c => (
                    <li key={c.id}>
                      <Link href={`/category/${c.slug}`} style={{ display: 'inline-block', padding: '7px 13px', borderRadius: '2px', fontSize: '12px', fontWeight: 700, textDecoration: 'none', color: 'var(--text2)', border: '1px solid var(--surface2)' }}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div className="cat-grid" style={{ marginTop: '18px' }}>
                  {videos.map((v, i) => <VideoCard key={v.id} video={v} index={i} />)}
                </div>
                <style>{`
                  .cat-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}
                  @media(min-width:1700px){.cat-grid{grid-template-columns:repeat(6,1fr)}}
                  @media(max-width:1200px){.cat-grid{grid-template-columns:repeat(4,1fr)}}
                  @media(max-width:900px){.cat-grid{grid-template-columns:repeat(3,1fr)}}
                  @media(max-width:640px){.cat-grid{grid-template-columns:repeat(2,1fr);gap:10px}}
                `}</style>
              </>
            )}
          </>
        )}
      </div>
    </main>
  )
}
