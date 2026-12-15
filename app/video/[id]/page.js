import { createClient } from '@supabase/supabase-js'
import VideoPageClient from './videopageclient'

// Generate dynamic metadata per video for Google
export async function generateMetadata({ params }) {
  const { id } = await params
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )

  const { data: video } = await supabase
    .from('videos')
    .select('title, description, thumbnail_url, curation_score, categories(name)')
    .eq('id', id)
    .eq('status', 'approved')
    .single()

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

export default function VideoPage() {
  return <VideoPageClient />
}
