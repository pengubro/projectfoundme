// ─────────────────────────────────────────────────────────────────────────────
// FILE A — save as: app/terms/page.js
// ─────────────────────────────────────────────────────────────────────────────
import TermsClient from './termsclient.js'

export const metadata = {
  title: 'Terms of Service — xPengu',
  description: 'Read the xPengu Terms of Service. By using our platform you agree to these terms covering age verification, content standards, user accounts, and copyright.',
  alternates: {
    canonical: 'https://xpengu.com/terms',
  },
  robots: {
    index: true,
    follow: false,
  },
}

export default function TermsPage() {
  return <TermsClient />
}