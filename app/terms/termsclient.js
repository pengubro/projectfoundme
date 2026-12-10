'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const LAST_UPDATED = 'July 2025'

const sections = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    content: `By accessing or using xPengu ("the Platform", "we", "us"), you confirm that you are at least 18 years of age, or the age of majority in your jurisdiction, whichever is higher. You confirm that accessing adult content is legal in your jurisdiction. You confirm that you have read, understood, and agree to be bound by these Terms of Service.

If you do not meet these requirements or do not agree to these terms, you must leave this site immediately. Your continued use of xPengu constitutes your acceptance of these terms in full.`,
  },
  {
    id: 'platform',
    title: '2. About the Platform',
    content: `xPengu is an independent, privately operated adult content curation platform. All content featured on this platform has been manually reviewed and curated before publication. xPengu does not produce, create, or direct any content. All videos are submitted by users or sourced from publicly available material and are reviewed for compliance before approval.

The platform is operated anonymously by a private individual. The operator reserves the right to modify, suspend, or discontinue the platform at any time without notice.`,
  },
  {
    id: 'age',
    title: '3. Age Verification',
    content: `xPengu contains sexually explicit material intended exclusively for adults. By proceeding past the age gate, you represent and warrant that:

• You are at least 18 years of age (or the legal age of majority in your jurisdiction).
• You understand that this site contains adult content.
• You are not accessing this site from a jurisdiction where such content is prohibited.
• You will not allow any minor to access this site through your device or account.

Any attempt to circumvent our age verification process is a violation of these terms and may be a violation of applicable law.`,
  },
  {
    id: 'content',
    title: '4. Content Standards',
    content: `All content on xPengu must meet the following standards without exception:

• All performers must be and appear to be at least 18 years of age.
• All content must depict consensual activities between adults.
• No content depicting minors, non-consensual acts, or illegal activities will be tolerated.
• Content involving minors will result in immediate removal, permanent ban, and referral to relevant law enforcement authorities without exception.

xPengu takes these standards seriously. We review every submission manually. If you encounter any content that appears to violate these standards, report it immediately using the report function on the video page.`,
  },
  {
    id: 'submissions',
    title: '5. User Submissions',
    content: `By submitting content to xPengu, you represent and warrant that:

• You own the content or have explicit permission from the copyright holder to submit it.
• All performers depicted are adults who have given their informed consent to the creation and distribution of the content.
• The content does not violate any applicable laws.
• You grant xPengu a non-exclusive, royalty-free license to host, display, and distribute the submitted content on the platform.

Submitting content you do not own or have permission to distribute is a violation of these terms and may expose you to legal liability. xPengu reserves the right to remove any submission without notice or explanation.`,
  },
  {
    id: 'accounts',
    title: '6. User Accounts',
    content: `You are responsible for maintaining the security of your account. Do not share your credentials with anyone. You are responsible for all activity that occurs under your account.

xPengu reserves the right to suspend or permanently ban any account that violates these terms, engages in abusive behavior, attempts to circumvent platform restrictions, or for any other reason at our sole discretion.

Banned users may not create new accounts. Attempting to circumvent a ban is a further violation of these terms.`,
  },
  {
    id: 'intellectual',
    title: '7. Intellectual Property',
    content: `The xPengu platform, including its design, code, branding, and curation system, is the intellectual property of the platform operator. You may not reproduce, copy, or distribute any part of the platform without explicit written permission.

User-submitted content remains the property of the original rights holder. By submitting content, you grant xPengu a license to host it but do not transfer ownership.

If you believe content on xPengu infringes your copyright, please submit a DMCA takedown request through our dedicated DMCA page.`,
  },
  {
    id: 'dmca',
    title: '8. DMCA & Copyright',
    content: `xPengu respects intellectual property rights and complies with the Digital Millennium Copyright Act to the extent applicable.

If you are a copyright holder and believe your work has been posted without authorization, you may submit a formal takedown request through our DMCA page. We will review and act on valid requests promptly.

Please note that submitting a false DMCA claim is a violation of federal law and may expose you to legal liability. We take both valid claims and bad faith claims seriously.`,
  },
  {
    id: 'premium',
    title: '9. Premium Subscriptions',
    content: `xPengu offers a Premium subscription tier at $9.99 per month. Premium subscriptions provide access to additional features and content as described on the Premium page.

Subscriptions are billed monthly. You may cancel at any time. Upon cancellation, your access continues until the end of the current billing period. No refunds are issued for partial months.

xPengu reserves the right to modify Premium pricing or features with reasonable notice to subscribers.`,
  },
  {
    id: 'disclaimer',
    title: '10. Disclaimers & Limitation of Liability',
    content: `xPengu is provided on an "as is" and "as available" basis without warranties of any kind. We do not guarantee uninterrupted access, error-free operation, or that the platform will meet your specific requirements.

To the maximum extent permitted by applicable law, xPengu and its operator shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the platform, including but not limited to loss of data, loss of revenue, or any other damages.

The operator's total liability to you for any claim arising from these terms or your use of the platform shall not exceed the amount you paid to xPengu in the 12 months preceding the claim.`,
  },
  {
    id: 'privacy',
    title: '11. Privacy',
    content: `Your use of xPengu is also governed by our Privacy Policy, which is incorporated into these Terms of Service by reference. Please review our Privacy Policy to understand our practices regarding your personal information.`,
  },
  {
    id: 'changes',
    title: '12. Changes to Terms',
    content: `xPengu reserves the right to update these Terms of Service at any time. Changes will be posted on this page with an updated date. Your continued use of the platform after changes are posted constitutes your acceptance of the new terms.

We encourage you to review these terms periodically.`,
  },
  {
    id: 'contact',
    title: '13. Contact',
    content: `For legal inquiries, DMCA requests, or any concerns regarding these terms, please use the contact methods available on our DMCA page. We respond to all legitimate inquiries.

The platform is operated anonymously. We do not publish personal contact information for the operator.`,
  },
]

export default function TermsPage() {
  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(null)

  useEffect(() => {
    setMounted(true)
    const handleScroll = () => {
      const scrollY = window.scrollY
      sections.forEach(s => {
        const el = document.getElementById(s.id)
        if (el && el.offsetTop - 120 <= scrollY) {
          setActive(s.id)
        }
      })
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (!mounted) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '6rem' }}>

      {/* Header */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '3.5rem 1.5rem 2.5rem',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '7px',
          background: 'rgba(42,120,214,0.1)',
          border: '1px solid rgba(42,120,214,0.2)',
          borderRadius: '999px',
          padding: '5px 14px', marginBottom: '1rem',
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2a78d6" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2a78d6', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Legal
          </span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text2)' }}>
          Last updated: {LAST_UPDATED}
        </p>
      </div>

      {/* Layout */}
      <div style={{
        maxWidth: '1100px', margin: '3rem auto 0',
        padding: '0 1.5rem',
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        gap: '2.5rem',
        alignItems: 'start',
      }}>

        {/* Sticky sidebar */}
        <div style={{
          position: 'sticky', top: '80px',
          background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '1.25rem',
          display: 'flex', flexDirection: 'column', gap: '2px',
        }}>
          <p style={{
            fontSize: '0.68rem', fontWeight: 800, color: 'var(--text2)',
            textTransform: 'uppercase', letterSpacing: '0.1em',
            marginBottom: '0.5rem', paddingLeft: '8px',
          }}>
            Contents
          </p>
          {sections.map(s => (
            <a
              key={s.id}
              href={`#${s.id}`}
              style={{
                fontSize: '0.78rem', fontWeight: active === s.id ? 700 : 500,
                color: active === s.id ? 'var(--accent)' : 'var(--text2)',
                textDecoration: 'none',
                padding: '5px 8px', borderRadius: '8px',
                background: active === s.id ? 'rgba(255,255,255,0.05)' : 'transparent',
                transition: 'all 0.15s',
                lineHeight: 1.3,
              }}
            >
              {s.title}
            </a>
          ))}
        </div>

        {/* Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          {/* Intro box */}
          <div style={{
            background: 'rgba(42,120,214,0.06)',
            border: '1px solid rgba(42,120,214,0.15)',
            borderRadius: '14px',
            padding: '1.25rem 1.5rem',
            fontSize: '0.875rem', color: 'var(--text2)', lineHeight: 1.7,
          }}>
            Please read these Terms of Service carefully before using xPengu.
            This is a real legal document. By using this platform you agree to everything written here.
            If you have questions, reach out via our{' '}
            <Link href="/dmca" style={{ color: 'var(--accent)', textDecoration: 'none' }}>contact page.</Link>
          </div>

          {sections.map(s => (
            <div key={s.id} id={s.id} style={{ scrollMarginTop: '100px' }}>
              <h2 style={{
                fontSize: '1.1rem', fontWeight: 800,
                color: 'var(--text)', marginBottom: '1rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}>
                {s.title}
              </h2>
              <div style={{
                fontSize: '0.9rem', color: 'var(--text2)',
                lineHeight: 1.8, whiteSpace: 'pre-line',
              }}>
                {s.content}
              </div>
            </div>
          ))}

          {/* Footer links */}
          <div style={{
            display: 'flex', gap: '1rem', flexWrap: 'wrap',
            paddingTop: '1.5rem',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}>
            <Link href="/privacy" style={{ fontSize: '0.82rem', color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Privacy Policy
            </Link>
            <Link href="/dmca" style={{ fontSize: '0.82rem', color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              DMCA Policy
            </Link>
            <Link href="/" style={{ fontSize: '0.82rem', color: 'var(--text2)', textDecoration: 'none' }}>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
