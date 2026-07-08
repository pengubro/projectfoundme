import DonateClient from './donateclient.js'

export const metadata = {
  title: 'Support xPengu — Help Keep Independent Curation Alive',
  description: 'xPengu is built and run by one independent person with zero corporate funding. Support the admin and keep human-curated adult content alive. Donate via crypto or Ko-fi.',
  alternates: {
    canonical: 'https://xpengu.com/donate',
  },
  openGraph: {
    title: 'Support xPengu — Help Keep Independent Curation Alive',
    description: 'Built by one person. Zero corporate funding. Support the admin and keep it going.',
    url: 'https://xpengu.com/donate',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
  },
}

export default function DonatePage() {
  return <DonateClient />
}