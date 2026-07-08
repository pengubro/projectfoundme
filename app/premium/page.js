import PremiumClient from './Premiumclient'

export const metadata = {
  title: 'xPengu Premium — No Ads, Exclusive Content, 4K',
  description: 'Upgrade to xPengu Premium for $9.99/month. Zero ads forever, premium-only curated content, 4K streaming, unlimited saves, early access to new drops. Cancel anytime.',
  alternates: {
    canonical: 'https://xpengu.com/premium',
  },
  openGraph: {
    title: 'xPengu Premium — No Ads, Exclusive Content',
    description: 'Zero ads. Premium-only curated content. 4K streaming. $9.99/month. Cancel anytime.',
    url: 'https://xpengu.com/premium',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'xPengu Premium — No Ads, Exclusive Content',
    description: 'Zero ads. Premium-only curated content. 4K streaming. $9.99/month.',
  },
}

export default function PremiumPage() {
  return <PremiumClient />
}