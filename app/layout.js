import { Inter } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import Navbar from '@/components/layout/Navbar'
import AgeGate from '@/components/AgeGate'
import Footer from '@/components/layout/Footer'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

const BASE_URL = 'https://xpengu.com'

export const metadata = {
  metadataBase: new URL(BASE_URL),

  // ── Primary SEO ──────────────────────────────────────────────────────────
  title: {
    default: 'xPengu',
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
        width: 1200,
        height: 630,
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
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/apple-touch-icon.png',
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',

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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Schema.org structured data for Google */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'xPengu',
              url: BASE_URL,
              description: 'xPengu is the only human-curated adult content platform. We have the top 1% adult content for which you scroll through hours wasting time to find some real perfect videos, join the community to help each other and enjoy the content of your type for free.',
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: `${BASE_URL}/?q={search_term_string}`,
                },
                'query-input': 'required name=search_term_string',
              },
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
