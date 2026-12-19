import Link from 'next/link'

export const metadata = {
  title: 'Content Compliance & Reporting',
  description: 'How xPengu keeps adult content lawful: 18+ only, consent, zero tolerance for minors and non-consensual content, and how to report a video.',
  alternates: { canonical: 'https://xpengu.com/compliance' },
  robots: { index: true, follow: false },
}

const box = {
  background: 'var(--surface)',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: '16px',
  padding: '1.5rem 1.6rem',
  marginBottom: '1.1rem',
}
const h2 = { fontSize: '1.1rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.6rem' }
const p = { fontSize: '0.92rem', lineHeight: 1.75, color: 'var(--text2)', margin: '0 0 0.6rem' }
const link = { color: '#ff3d3d', textDecoration: 'underline' }

export default function CompliancePage() {
  return (
    <main style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '6rem' }}>
      <div style={{
        background: 'var(--surface)', borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '3.5rem 1.5rem 2.5rem', textAlign: 'center',
      }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Content Compliance &amp; Reporting
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text2)', maxWidth: '620px', margin: '0 auto' }}>
          xPengu is for adults only. Here is what we allow, what we never allow, and how to get something removed.
        </p>
      </div>

      <div style={{ maxWidth: '780px', margin: '2.5rem auto 0', padding: '0 1.5rem' }}>
        <section style={box}>
          <h2 style={h2}>Adults only</h2>
          <p style={p}>
            xPengu is restricted to people aged 18 or older (or the age of majority where they live,
            if higher). The site carries the RTA &quot;Restricted To Adults&quot; label so parental
            control software can block it. If you are not an adult, leave now.
          </p>
        </section>

        <section style={box}>
          <h2 style={h2}>What is never allowed</h2>
          <p style={p}>We remove this content and close the accounts involved:</p>
          <p style={p}>
            Anyone under 18, or anyone who appears to be. Anything filmed or shared without the
            clear consent of every person in it, including hidden cameras, leaked or revenge
            content, and anyone who was drunk, drugged or forced. Deepfakes or edits that put a real
            person into sexual content. Trafficking or coercion. Content involving animals.
            Real violence or injury.
          </p>
          <p style={p}>
            Content involving minors is reported to the authorities, including the NCMEC CyberTipline
            where it applies. There are no warnings and no second chances.
          </p>
        </section>

        <section style={box}>
          <h2 style={h2}>How videos get onto xPengu</h2>
          <p style={p}>
            Videos are reviewed by a person before they go live. Everyone who contributes content has
            to confirm that every performer is an adult who agreed to take part, and that they have
            the right to share the video. xPengu does not produce the videos it features. Records
            showing performer age and consent are kept by the producer or contributor of each video.
          </p>
          <p style={p}>
            For record requests from authorities, contact{' '}
            <a style={link} href="mailto:abuse@xpengu.com">abuse@xpengu.com</a>.
          </p>
        </section>

        <section style={box}>
          <h2 style={h2}>Report a video</h2>
          <p style={p}>
            <strong>Copyright:</strong> use the{' '}
            <Link style={link} href="/dmca">DMCA takedown form</Link>.
          </p>
          <p style={p}>
            <strong>Underage, non-consensual, private or illegal content:</strong> email{' '}
            <a style={link} href="mailto:abuse@xpengu.com">abuse@xpengu.com</a> with the link to the video
            and what is wrong. If you are in the video and did not agree to it being online, say so and
            we will treat it as urgent. You can also use the report button on any video page.
          </p>
          <p style={p}>
            We review every report. Reports about minors or lack of consent are handled first, and the
            video is taken down while we check.
          </p>
        </section>

        <p style={{ ...p, textAlign: 'center', fontSize: '0.8rem' }}>
          See also our <Link style={link} href="/terms">Terms of Service</Link> and{' '}
          <Link style={link} href="/privacy">Privacy Policy</Link>.
        </p>
      </div>
    </main>
  )
}
