import HomeClient from './Homeclient.js'

export const metadata = {
  title: 'xPengu',
  description: 'Stop wasting hours searching. xPengu is the only human-curated adult platform where every video is hand-picked with a curation score. Top 1% only, No algorithm, No fillers.',
  keywords: [
    'curated adult content',
    'best adult videos',
    'human curated adult',
    'top adult content platform',
    'hand picked adult videos',
    'xpengu',
    'adult curation',
    'premium adult content free',
  ],
  alternates: {
    canonical: 'https://xpengu.com',
  },
  openGraph: {
    title: 'xPengu',
    description: 'Stop wasting hours searching. xPengu is the only human-curated adult platform where every video is hand-picked with a curation score. Top 1% only, No algorithm, No fillers.',
    url: 'https://xpengu.com',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'xPengu',
    description: 'Stop wasting hours searching. xPengu is the only human-curated adult platform where every video is hand-picked with a curation score. Top 1% only, No algorithm, No fillers.',
  },
}

export default function HomePage() {
  return <HomeClient />
}