import PrivacyClient from './privacyclient.js'

export const metadata = {
  title: 'Privacy Policy | xPengu',
  description: 'xPengu Privacy Policy. We collect minimum data, never sell it, and never track you across the web. Read how we handle your information.',
  alternates: {
    canonical: 'https://xpengu.com/privacy',
  },
  robots: {
    index: true,
    follow: false,
  },
}

export default function PrivacyPage() {
  return <PrivacyClient />
}
