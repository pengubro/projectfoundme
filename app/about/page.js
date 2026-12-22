import Link from 'next/link'

export const metadata = {
  title: 'About xPengu',
  description: 'How xPengu works: every adult video is picked by a real person, scored out of 100, and only the top 1% are published. Free to watch.',
  alternates: { canonical: 'https://xpengu.com/about' },
}

const FAQ = [
  ['What is xPengu?', 'xPengu is a human-curated adult video site. A real person watches and picks every video, so you spend your time watching instead of scrolling through filler.'],
  ['How are videos chosen?', 'The curator reviews videos by hand and only publishes the best of them, about the top 1%. Each published video gets a curation score out of 100, and often a short note on why it made the cut.'],
  ['Is there an algorithm?', 'No. The home page shows the newest picks, and you can sort by trending or most viewed. Tonight\'s Pick is chosen from the highest-scored videos and changes every night.'],
  ['Is xPengu free?', 'Yes. Watching is free and you do not need an account. A paid Premium plan is planned, and you can join the waitlist on the Premium page.'],
  ['Do I need an account?', 'Not to watch. An account lets you save videos for later, comment, react and get picks based on what you liked.'],
  ['Is xPengu for adults only?', 'Yes. You must be 18 or older, or the legal age where you live. The site carries the RTA adult label so parental controls can block it.'],
  ['What content is not allowed?', 'Anyone under 18, anything without clear consent from everyone in it, leaked or hidden-camera content, deepfakes of real people, trafficking, content involving animals, and real violence. The Compliance page has the full list.'],
  ['How do I report a video or ask for removal?', 'Use the Compliance and Reporting page. For copyright, use the DMCA takedown form. Reports about minors or missing consent are handled first.'],
]

export default function AboutPage() {
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  const link = { color: 'var(--accent)', textDecoration: 'underline' }
  return (
    <main style={{ background: 'var(--background)', minHeight: '100vh', paddingBottom: '5rem' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }} />
      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '3rem 1.5rem 0' }}>
        <h1 style={{ fontSize: 'clamp(1.8rem,4vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', color: 'var(--text)', marginBottom: '0.75rem' }}>
          About xPengu
        </h1>
        <p style={{ fontSize: '1.05rem', lineHeight: 1.75, color: 'var(--text2)', marginBottom: '2.5rem' }}>
          xPengu is a human-curated adult video site. One person watches, picks and scores every video, and only the top 1% get in.
          Free to watch. No algorithm. No filler.
        </p>

        <h2 style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--text)', marginBottom: '1rem' }}>
          Questions
        </h2>
        <div>
          {FAQ.map(([q, a]) => (
            <section key={q} style={{ padding: '1.1rem 0', borderTop: '1px solid var(--surface2)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>{q}</h3>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.75, color: 'var(--text2)', margin: 0 }}>{a}</p>
            </section>
          ))}
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text2)', marginTop: '2rem' }}>
          Read the <Link href="/compliance" style={link}>Compliance and Reporting</Link> page, the{' '}
          <Link href="/terms" style={link}>Terms</Link> and the <Link href="/privacy" style={link}>Privacy Policy</Link>.
        </p>
      </div>
    </main>
  )
}
