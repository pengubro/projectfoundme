import Link from 'next/link'
import { notFound } from 'next/navigation'
import VideoCard from '@/components/Videocard'
import { getCategoryPage } from '@/lib/feed'

// One real, crawlable page per category: the videos are in the HTML itself.

export async function generateMetadata({ params }) {
  const { slug } = await params
  const data = await getCategoryPage(slug)
  if (!data) return { title: 'Category not found', robots: { index: false, follow: true } }
  const { category } = data
  const description = category.description
    ? category.description.slice(0, 155)
    : `Hand-picked ${category.name} adult videos on xPengu. A real person picks every video, only the top 1% make it in. Free to watch.`
  return {
    title: `${category.name} Videos`,
    description,
    alternates: { canonical: `https://xpengu.com/category/${slug}` },
    openGraph: { title: `${category.name} Videos | xPengu`, description, url: `https://xpengu.com/category/${slug}`, images: [{ url: '/og-image.jpg', width: 1600, height: 840 }] },
    twitter: { card: 'summary_large_image', title: `${category.name} Videos | xPengu`, description, images: ['/og-image.jpg'] },
  }
}

export default async function CategoryPage({ params }) {
  const { slug } = await params
  const data = await getCategoryPage(slug)
  if (!data) notFound()
  const { category, videos, count, categories } = data

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: `${category.name} Videos`,
        url: `https://xpengu.com/category/${slug}`,
        isPartOf: { '@type': 'WebSite', name: 'xPengu', url: 'https://xpengu.com' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://xpengu.com' },
          { '@type': 'ListItem', position: 2, name: category.name, item: `https://xpengu.com/category/${slug}` },
        ],
      },
      {
        '@type': 'ItemList',
        itemListElement: videos.slice(0, 30).map((v, i) => ({
          '@type': 'ListItem', position: i + 1, url: `https://xpengu.com/video/${v.id}`, name: v.title,
        })),
      },
    ],
  }

  return (
    <main style={{ background: 'var(--background)', minHeight: '100vh' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }} />
      <div className="max-w-7xl mx-auto px-4" style={{ paddingTop: '36px', paddingBottom: '56px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '14px' }}>
          <Link href="/" style={{ color: 'var(--text2)', textDecoration: 'none' }}>Home</Link>
          <span aria-hidden="true"> / </span>
          <span style={{ color: 'var(--text)' }}>{category.name}</span>
        </nav>

        <h1 style={{ fontSize: 'clamp(1.8rem,4vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', color: 'var(--text)', marginBottom: '8px' }}>
          {category.name} videos
        </h1>
        <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--text2)', maxWidth: '640px', marginBottom: '24px' }}>
          {category.description || `Hand-picked ${category.name} videos. A real person picks every one, and only the top 1% make it in.`}
          {count > 0 && <> {count} {count === 1 ? 'video' : 'videos'} so far.</>}
        </p>

        <ul style={{ listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '8px', padding: 0, marginBottom: '28px' }}>
          {categories.map(c => (
            <li key={c.id}>
              <Link href={`/category/${c.slug}`} style={{
                display: 'inline-block', padding: '7px 13px', borderRadius: '2px', fontSize: '12px', fontWeight: 700, textDecoration: 'none',
                background: c.slug === slug ? 'var(--accent-fill)' : 'transparent',
                color: c.slug === slug ? '#fff' : 'var(--text2)',
                border: `1px solid ${c.slug === slug ? 'var(--accent)' : 'var(--surface2)'}`,
              }}>{c.name}</Link>
            </li>
          ))}
        </ul>

        {videos.length === 0 ? (
          <p style={{ color: 'var(--text2)' }}>Nothing here yet. New picks land every week.</p>
        ) : (
          <>
            <div className="cat-grid">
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
      </div>
    </main>
  )
}
