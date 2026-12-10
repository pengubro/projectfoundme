import DMCAClient from './DMCAclient.js'

export const metadata = {
  title: 'DMCA Takedown Request | xPengu',
  description: 'Submit a DMCA copyright takedown request to xPengu. We take intellectual property rights seriously and respond to all valid claims promptly.',
  alternates: {
    canonical: 'https://xpengu.com/dmca',
  },
  openGraph: {
    title: 'DMCA Takedown Request | xPengu',
    description: 'Submit a DMCA copyright takedown request. We respond to all valid claims promptly.',
    url: 'https://xpengu.com/dmca',
  },
  robots: {
    index: true,
    follow: false,
  },
}

export default function DMCAPage() {
  return <DMCAClient />
}
