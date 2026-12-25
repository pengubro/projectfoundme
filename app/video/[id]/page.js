import VideoPageClient from './videopageclient'
import { getVideoPage } from '@/lib/feed'
import { getAdConfig } from '@/lib/ads'

function isoDuration(sec) {
  const n = Math.max(0, Math.round(Number(sec) || 0))
  const h = Math.floor(n / 3600)
  const m = Math.floor((n % 3600) / 60)
  const r = n % 60
  return `PT${h ? h + 'H' : ''}${m ? m + 'M' : ''}${r || (!h && !m) ? r + 'S' : ''}`
}

export async function generateMetadata({ params }) {
  const { id } = await params
  const data = await getVideoPage(id)
  const video = data && data.video

  if (!video) {
    return {
      title: 'Video Not Found',
      description: 'This video could not be found on xPengu.',
      robots: { index: false, follow: true },
    }
  }

  const category = video.categories?.name || 'Adult'
  const score = video.curation_score ? ` Curation score: ${video.curation_score}/100.` : ''
  const description = video.description
    ? video.description.slice(0, 155)
    : `Watch ${video.title} on xPengu. Hand-picked ${category} content.${score} Top 1% only.`

  return {
    title: video.title, // the layout adds "| xPengu"
    description,
    alternates: { canonical: `https://xpengu.com/video/${id}` },
    openGraph: {
      title: `${video.title} | xPengu`,
      description,
      url: `https://xpengu.com/video/${id}`,
      type: 'video.other',
      images: video.thumbnail_url
        ? [{ url: video.thumbnail_url, width: 1280, height: 720 }]
        : [{ url: '/og-image.jpg', width: 1600, height: 840 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${video.title} | xPengu`,
      description,
      images: video.thumbnail_url ? [video.thumbnail_url] : ['/og-image.jpg'],
    },
  }
}

export default async function VideoPage({ params }) {
  const { id } = await params
  let data = null
  try { data = await getVideoPage(id) } catch (e) { data = null }
  const video = data && data.video
  const ads = await getAdConfig()

  let graph = null
  if (video) {
    const url = `https://xpengu.com/video/${id}`
    const org = { '@type': 'Organization', name: 'xPengu', logo: { '@type': 'ImageObject', url: 'https://xpengu.com/icon-512.png' } }
    const obj = {
      '@type': 'VideoObject',
      '@id': `${url}#video`,
      name: video.title,
      description: (video.description || `Watch ${video.title} on xPengu. Hand-picked adult content, top 1% only.`).slice(0, 300),
      thumbnailUrl: video.thumbnail_url ? [video.thumbnail_url] : ['https://xpengu.com/og-image.jpg'],
      uploadDate: video.created_at && !isNaN(new Date(video.created_at).getTime()) ? new Date(video.created_at).toISOString() : undefined,
      duration: video.duration_seconds ? isoDuration(video.duration_seconds) : undefined,
      url,
      isFamilyFriendly: false,
      publisher: org,
    }
    if (video.video_url && /^https:\/\//.test(video.video_url) && !video.is_premium_only) obj.contentUrl = video.video_url
    if (video.categories && video.categories.name) obj.genre = video.categories.name
    if (video.view_count) obj.interactionStatistic = { '@type': 'InteractionCounter', interactionType: { '@type': 'WatchAction' }, userInteractionCount: video.view_count }
    const crumbs = [{ name: 'Home', item: 'https://xpengu.com' }]
    if (video.categories && video.categories.slug) crumbs.push({ name: video.categories.name, item: `https://xpengu.com/category/${video.categories.slug}` })
    crumbs.push({ name: video.title, item: url })
    graph = {
      '@context': 'https://schema.org',
      '@graph': [
        obj,
        { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })) },
      ],
    }
  }

  return (
    <>
      {graph && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }}
        />
      )}
      <VideoPageClient initial={data} ads={ads} />
    </>
  )
}
