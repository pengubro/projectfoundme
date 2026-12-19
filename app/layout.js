import { Inter } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import Navbar from '@/components/layout/Navbar'
import AgeGate from '@/components/AgeGate'
import Footer from '@/components/layout/Footer'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

const BASE_URL = 'https://xpengu.com'

export const viewport = {
  themeColor: '#0a0a0a',
  colorScheme: 'dark light',
}

export const metadata = {
  metadataBase: new URL(BASE_URL),
  applicationName: 'xPengu',

  // ── Primary SEO ──────────────────────────────────────────────────────────
  title: {
    default: 'xPengu | The Top 1% of Adult Videos, Human-Curated',
    template: '%s | xPengu',
  },
  description: 'xPengu is the only human-curated adult content platform. We have the top 1% adult content for which you scroll through hours wasting time to find some real perfect videos, join the community to help each other and enjoy the content of your type for free.',


  keywords: [
    'curated adult content',
    'best adult videos',
    'human curated porn',
    'top adult content',
    'premium adult curation',
    'adult content platform',
    'hand picked adult videos',
    'xpengu',
  ],

  // ── Canonical ────────────────────────────────────────────────────────────
  alternates: {
    canonical: BASE_URL,
  },

  // ── Open Graph (Facebook, Discord, WhatsApp previews) ────────────────────
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: BASE_URL,
    siteName: 'xPengu',
    title: 'xPengu',
    description: 'xPengu is the only human-curated adult content platform. We have the top 1% adult content for which you scroll through hours wasting time to find some real perfect videos, join the community to help each other and enjoy the content of your type for free.',
    images: [
      {
        url: `${BASE_URL}/og-image.jpg`,
        width: 1600,
        height: 840,
        alt: 'xPengu: The Top 1% Human Curated Adult Platform',
      },
    ],
  },

  // ── Twitter/X Card ───────────────────────────────────────────────────────
  twitter: {
    card: 'summary_large_image',
    title: 'xPengu',
    description: 'xPengu is the only human-curated adult content platform. We have the top 1% adult content for which you scroll through hours wasting time to find some real perfect videos, join the community to help each other and enjoy the content of your type for free.',
    images: [`${BASE_URL}/og-image.jpg`],
  },

  // ── Robots ───────────────────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // ── Icons ────────────────────────────────────────────────────────────────
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',

  // ── Adult-site labels (parental controls + ad networks look for these) ───
  other: {
    rating: 'adult',
    RATING: 'RTA-5042-1996-1400-1577-RTA',
  },

  // ── Verification (add these when you set up Google Search Console) ───────
  // verification: {
  //   google: 'YOUR_GOOGLE_VERIFICATION_CODE',
  // },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect for performance */}

        {/* Schema.org structured data for Google */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': `${BASE_URL}/#website`,
                  name: 'xPengu',
                  alternateName: ['XPengu'],
                  url: `${BASE_URL}/`,
                  inLanguage: 'en',
                  description: 'Human-curated adult videos. Only the top 1%.',
                  publisher: { '@id': `${BASE_URL}/#organization` },
                },
                {
                  '@type': 'Organization',
                  '@id': `${BASE_URL}/#organization`,
                  name: 'xPengu',
                  url: `${BASE_URL}/`,
                  logo: {
                    '@type': 'ImageObject',
                    url: `${BASE_URL}/icon-512.png`,
                    width: 512,
                    height: 512,
                  },
                },
              ],
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AgeGate />
          <Navbar />
          {children}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
