'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const LAST_UPDATED = 'July 2025'

const sections = [
  {
    id: 'intro',
    title: '1. Introduction',
    content: `xPengu ("we", "us", "the Platform") is committed to protecting your privacy. This Privacy Policy explains what information we collect, how we use it, and what rights you have regarding your data.

This platform is operated by a private individual. We collect the minimum data necessary to operate the service. We do not sell your data. We do not share your data with advertisers. You are not the product here.`,
  },
  {
    id: 'collect',
    title: '2. Information We Collect',
    content: `We collect the following information:

ACCOUNT INFORMATION
• Email address (used for authentication only)
• Username (chosen by you, displayed publicly)
• Display name and bio (optional, set by you)

USAGE DATA
• Videos you watch (stored locally for recommendations, not tracked externally)
• Videos you save to Watch Later
• Comments and reactions you post
• Videos you submit for review

TECHNICAL DATA
• IP address (collected by Cloudflare for security and DDoS protection)
• Browser type and device information (collected by Cloudflare)
• Page views and navigation (collected via Cloudflare Analytics, which is privacy-friendly with no personal tracking)

PAYMENT DATA
• We do not store payment information. Payments are processed by third-party providers (Ko-fi, Stripe) under their own privacy policies.`,
  },
  {
    id: 'use',
    title: '3. How We Use Your Information',
    content: `We use your information exclusively to:

• Operate and improve the platform
• Authenticate your account and keep it secure
• Display your profile information as you have set it
• Process content submissions and moderation
• Respond to support and legal requests
• Detect and prevent abuse, spam, and policy violations

We do not use your information for advertising profiling. We do not sell your data to any third party. Ever.`,
  },
  {
    id: 'storage',
    title: '4. Data Storage & Security',
    content: `Your account data is stored in Supabase, a secure cloud database provider with industry-standard encryption at rest and in transit.

Video files are stored on Cloudflare R2, a globally distributed object storage service.

We implement reasonable technical and organizational measures to protect your data. However, no system is completely secure. You are responsible for keeping your account credentials safe.`,
  },
  {
    id: 'cookies',
    title: '5. Cookies & Local Storage',
    content: `xPengu uses minimal cookies and local storage:

• Age verification status (stored in your browser's localStorage and never sent to our servers)
• Authentication session token (required for login, stored as a secure cookie)
• Theme preference (stored locally)

We do not use tracking cookies. We do not use advertising cookies. We do not use third-party analytics that track you across websites.`,
  },
  {
    id: 'third',
    title: '6. Third-Party Services',
    content: `xPengu uses the following third-party services:

SUPABASE: Database and authentication. Privacy policy at supabase.com/privacy
CLOUDFLARE: Hosting, CDN, and storage. Privacy policy at cloudflare.com/privacypolicy
KO-FI: Donation processing. Privacy policy at ko-fi.com/privacy
STRIPE: Payment processing (when enabled). Privacy policy at stripe.com/privacy

Each third-party service has its own privacy policy. We are not responsible for their data practices.`,
  },
  {
    id: 'rights',
    title: '7. Your Rights',
    content: `You have the following rights regarding your data:

• ACCESS: You can view your profile data at any time in your account settings.
• CORRECTION: You can update your display name, bio, and other profile information at any time.
• DELETION: You can request deletion of your account and associated data by contacting us. We will process deletion requests within 30 days.
• PORTABILITY: You can request a copy of your data by contacting us.

To exercise any of these rights, reach out via our contact page.`,
  },
  {
    id: 'minors',
    title: '8. Minors',
    content: `xPengu is strictly for adults aged 18 and over. We do not knowingly collect data from minors. If you believe a minor has created an account on our platform, contact us immediately and we will delete the account and all associated data without delay.`,
  },
  {
    id: 'changes',
    title: '9. Changes to This Policy',
    content: `We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated date. Your continued use of the platform after changes are posted constitutes your acceptance of the updated policy.`,
  },
  {
    id: 'contact',
    title: '10. Contact',
    content: `For privacy-related requests, data deletion, or any concerns about this policy, please use the contact options available on our DMCA page. We respond to all legitimate privacy requests.`,
  },
]

export default function PrivacyPage() {
  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(null)

  useEffect(() => {
    setMounted(true)
    const handleScroll = () => {
      sections.forEach(s => {
        const el = document.getElementById(s.id)
        if (el && el.offsetTop - 120 <= window.scrollY) {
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
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '3.5rem 1.5rem 2.5rem',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '7px',
          background: 'rgba(27,175,122,0.1)',
          border: '1px solid rgba(27,175,122,0.2)',
          borderRadius: '999px',
          padding: '5px 14px', marginBottom: '1rem',
        }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1baf7a" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1baf7a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Legal
          </span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text2)' }}>Last updated: {LAST_UPDATED}</p>
      </div>

      <div style={{
        maxWidth: '1100px', margin: '3rem auto 0',
        padding: '0 1.5rem',
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        gap: '2.5rem',
        alignItems: 'start',
      }}>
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
            <a key={s.id} href={`#${s.id}`} style={{
              fontSize: '0.78rem', fontWeight: active === s.id ? 700 : 500,
              color: active === s.id ? 'var(--accent)' : 'var(--text2)',
              textDecoration: 'none',
              padding: '5px 8px', borderRadius: '8px',
              background: active === s.id ? 'rgba(255,255,255,0.05)' : 'transparent',
              transition: 'all 0.15s', lineHeight: 1.3,
            }}>
              {s.title}
            </a>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          <div style={{
            background: 'rgba(27,175,122,0.06)',
            border: '1px solid rgba(27,175,122,0.15)',
            borderRadius: '14px',
            padding: '1.25rem 1.5rem',
            fontSize: '0.875rem', color: 'var(--text2)', lineHeight: 1.7,
          }}>
            Short version: We collect the minimum data needed to run the site. We do not sell it. We do not track you across the web. You can delete your account anytime.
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

          <div style={{
            display: 'flex', gap: '1rem', flexWrap: 'wrap',
            paddingTop: '1.5rem',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}>
            <Link href="/terms" style={{ fontSize: '0.82rem', color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Terms of Service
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
