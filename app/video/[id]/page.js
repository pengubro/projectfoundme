import { createClient } from '@supabase/supabase-js'
import VideoPageClient from './videopageclient'

// Generate dynamic metadata per video for Google
import { cache } from 'react'

const getVideo = cache(async (id) => {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
  const { data } = await supabase
    .from('videos')
    .select('title, description, thumbnail_url, curation_score, duration_seconds, created_at, categories(name)')
    .eq('id', id)
    .eq('status', 'approved')
    .single()
  return data || null
})

function isoDuration(sec) {
  const n = Math.max(0, Math.round(Number(sec) || 0))
  const h = Math.floor(n / 3600)
  const m = Math.floor((n % 3600) / 60)
  const r = n % 60
  return `PT${h ? h + 'H' : ''}${m ? m + 'M' : ''}${r || (!h && !m) ? r + 'S' : ''}`
}

export async function generateMetadata({ params }) {
  const { id } = await params
  const video = await getVideo(id)

  if (!video) {
    return {
      title: 'Video Not Found',
      description: 'This video could not be found on xPengu.',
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
    openGraph: {
      title: `${video.title} | xPengu`,
      description,
      url: `https://xpengu.com/video/${id}`,
      type: 'video.other',
      images: video.thumbnail_url
        ? [{ url: video.thumbnail_url, width: 1280, height: 720 }]
        : [{ url: '/og-image.jpg', width: 1200, height: 630 }],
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
  const video = await getVideo(id)
  let ld = null
  if (video) {
    ld = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: video.title,
      description: (video.description || `Watch ${video.title} on xPengu. Hand-picked adult content, top 1% only.`).slice(0, 300),
      thumbnailUrl: video.thumbnail_url ? [video.thumbnail_url] : ['https://xpengu.com/og-image.jpg'],
      uploadDate: video.created_at ? new Date(video.created_at).toISOString() : undefined,
      duration: video.duration_seconds ? isoDuration(video.duration_seconds) : undefined,
      url: `https://xpengu.com/video/${id}`,
      isFamilyFriendly: false,
      publisher: {
        '@type': 'Organization',
        name: 'xPengu',
        logo: { '@type': 'ImageObject', url: 'https://xpengu.com/icon-512.png' },
      },
    }
  }
  return (
    <>
      {ld && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
        />
      )}
      <VideoPageClient />
    </>
  )
}
