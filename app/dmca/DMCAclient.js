'use client'
import { useState, useEffect } from 'react'
import Turnstile from '@/components/Turnstile'
import Link from 'next/link'

const STEPS = ['Your Info', 'Content Details', 'Declaration', 'Submit']

function StepIndicator({ current }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0',
      marginBottom: '2.5rem',
    }}>
      {STEPS.map((step, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={step} style={{ display: 'flex', alignItems: 'center' }}>
            {/* Circle */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '2px',
                background: done ? '#1baf7a' : active ? 'var(--accent-fill)' : 'var(--surface2)',
                border: `2px solid ${done ? '#1baf7a' : active ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.3s',
                flexShrink: 0,
              }}>
                {done ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <span style={{
                    fontSize: '0.78rem', fontWeight: 800,
                    color: active ? '#fff' : 'var(--text2)',
                  }}>
                    {i + 1}
                  </span>
                )}
              </div>
              <span style={{
                fontSize: '0.68rem', fontWeight: 700,
                color: active ? 'var(--text)' : 'var(--text2)',
                textTransform: 'uppercase', letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
              }}>
                {step}
              </span>
            </div>

            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div style={{
                width: 60, height: 2,
                background: done ? '#1baf7a' : 'rgba(255,255,255,0.08)',
                margin: '0 4px',
                marginBottom: '22px',
                transition: 'background 0.3s',
                flexShrink: 0,
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  background: 'var(--surface2)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: '2px',
  color: 'var(--text)',
  fontSize: '0.9rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  transition: 'border-color 0.15s',
}

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem', fontWeight: 700,
  color: 'var(--text2)',
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  marginBottom: '8px',
}

function FieldGroup({ label, hint, children }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <label style={labelStyle}>{label}</label>
      {children}
      {hint && <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '5px', lineHeight: 1.4 }}>{hint}</p>}
    </div>
  )
}

// ── Step 1: Your Info ──────────────────────────────────────────────────────────
function Step1({ data, setData }) {
  return (
    <div>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
        Your Information
      </h2>
      <p style={{ fontSize: '0.875rem', color: 'var(--text2)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        We need your contact details to process the DMCA takedown request. This information is kept confidential.
      </p>

      <FieldGroup label="Full Legal Name" hint="Your real name as the copyright holder or authorized representative.">
        <input
          style={inputStyle}
          placeholder="John Smith"
          value={data.name}
          onChange={e => setData({ ...data, name: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup label="Email Address" hint="We will contact you at this address regarding your request.">
        <input
          type="email"
          style={inputStyle}
          placeholder="you@example.com"
          value={data.email}
          onChange={e => setData({ ...data, email: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup label="Company / Organization" hint="Optional. Leave blank if filing as an individual.">
        <input
          style={inputStyle}
          placeholder="Your company (optional)"
          value={data.company}
          onChange={e => setData({ ...data, company: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup label="Country">
        <input
          style={inputStyle}
          placeholder="United States"
          value={data.country}
          onChange={e => setData({ ...data, country: e.target.value })}
        />
      </FieldGroup>
    </div>
  )
}

// ── Step 2: Content Details ────────────────────────────────────────────────────
function Step2({ data, setData }) {
  return (
    <div>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
        Content Details
      </h2>
      <p style={{ fontSize: '0.875rem', color: 'var(--text2)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        Identify the content you believe infringes your copyright and describe the original work.
      </p>

      <FieldGroup
        label="URL of Infringing Content"
        hint="Paste the full URL of the video or page on xPengu that contains the infringing material."
      >
        <input
          style={inputStyle}
          placeholder="https://xpengu.com/video/..."
          value={data.infringingUrl}
          onChange={e => setData({ ...data, infringingUrl: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup
        label="Description of Original Work"
        hint="Describe the copyrighted work that you claim has been infringed. Be specific."
      >
        <textarea
          style={{ ...inputStyle, resize: 'vertical' }}
          placeholder="e.g. I am the original creator of this video, first published on [platform] on [date]..."
          rows={4}
          value={data.originalWork}
          onChange={e => setData({ ...data, originalWork: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup
        label="Link to Original Work"
        hint="Optional but strongly recommended. Provide a URL where the original content can be found."
      >
        <input
          style={inputStyle}
          placeholder="https://... (where your original content lives)"
          value={data.originalUrl}
          onChange={e => setData({ ...data, originalUrl: e.target.value })}
        />
      </FieldGroup>

      <FieldGroup
        label="Additional Details"
        hint="Anything else you want us to know about this claim."
      >
        <textarea
          style={{ ...inputStyle, resize: 'vertical' }}
          placeholder="Optional additional context..."
          rows={3}
          value={data.details}
          onChange={e => setData({ ...data, details: e.target.value })}
        />
      </FieldGroup>
    </div>
  )
}

// ── Step 3: Declaration ────────────────────────────────────────────────────────
function Step3({ data, setData }) {
  const checks = [
    {
      key: 'goodFaith',
      text: 'I have a good faith belief that the use of the material described above is not authorized by the copyright owner, its agent, or the law.',
    },
    {
      key: 'accurate',
      text: 'The information in this notification is accurate.',
    },
    {
      key: 'authorized',
      text: 'I am the copyright owner, or I am authorized to act on behalf of the copyright owner.',
    },
    {
      key: 'perjury',
      text: 'I understand that under 17 U.S.C. § 512(f), I may be liable for damages, including costs and attorneys\' fees, if I knowingly materially misrepresent that material is infringing.',
    },
  ]

  const allChecked = checks.every(c => data[c.key])

  return (
    <div>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
        Legal Declaration
      </h2>
      <p style={{ fontSize: '0.875rem', color: 'var(--text2)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        You must agree to all of the following statements under penalty of perjury before submitting.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.75rem' }}>
        {checks.map(c => (
          <div
            key={c.key}
            onClick={() => setData({ ...data, [c.key]: !data[c.key] })}
            style={{
              display: 'flex', gap: '14px', alignItems: 'flex-start',
              background: data[c.key] ? 'rgba(27,175,122,0.07)' : 'var(--surface2)',
              border: `1px solid ${data[c.key] ? 'rgba(27,175,122,0.3)' : 'rgba(255,255,255,0.06)'}`,
              borderRadius: '2px',
              padding: '14px 16px',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            <div style={{
              width: 22, height: 22, borderRadius: '2px', flexShrink: 0,
              background: data[c.key] ? '#1baf7a' : 'var(--surface)',
              border: `2px solid ${data[c.key] ? '#1baf7a' : 'rgba(255,255,255,0.15)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s', marginTop: '1px',
            }}>
              {data[c.key] && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text)', lineHeight: 1.6, margin: 0 }}>
              {c.text}
            </p>
          </div>
        ))}
      </div>

      <FieldGroup
        label="Electronic Signature"
        hint="Type your full legal name as your electronic signature."
      >
        <input
          style={{
            ...inputStyle,
            fontStyle: 'italic',
            fontSize: '1rem',
            borderColor: data.signature ? 'rgba(27,175,122,0.4)' : 'rgba(255,255,255,0.08)',
          }}
          placeholder="Type your full name to sign"
          value={data.signature}
          onChange={e => setData({ ...data, signature: e.target.value })}
        />
      </FieldGroup>

      {!allChecked && (
        <div style={{
          background: 'rgba(255,149,0,0.08)',
          border: '1px solid rgba(255,149,0,0.2)',
          borderRadius: '2px',
          padding: '10px 14px',
          fontSize: '0.82rem',
          color: '#ff9500',
          marginTop: '0.5rem',
        }}>
          You must check all boxes above before proceeding.
        </div>
      )}
    </div>
  )
}

// ── Step 4: Review & Submit ────────────────────────────────────────────────────
function Step4({ data, onSubmit, submitting, token, setToken, resetKey }) {
  const rows = [
    { label: 'Name', value: data.name },
    { label: 'Email', value: data.email },
    { label: 'Company', value: data.company || 'N/A' },
    { label: 'Country', value: data.country },
    { label: 'Infringing URL', value: data.infringingUrl },
    { label: 'Original Work', value: data.originalWork },
    { label: 'Signature', value: data.signature },
  ]

  return (
    <div>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
        Review Your Request
      </h2>
      <p style={{ fontSize: '0.875rem', color: 'var(--text2)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        Please review your submission carefully. Once submitted, our team will process it within 3-5 business days.
      </p>

      <div style={{
        background: 'var(--surface2)',
        borderRadius: '2px',
        overflow: 'hidden',
        marginBottom: '1.75rem',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>
        {rows.map((r, i) => (
          <div key={r.label} style={{
            display: 'flex', gap: '1rem',
            padding: '12px 16px',
            borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
            flexWrap: 'wrap',
          }}>
            <span style={{
              fontSize: '0.75rem', fontWeight: 700,
              color: 'var(--text2)', textTransform: 'uppercase',
              letterSpacing: '0.06em', minWidth: '120px', flexShrink: 0,
            }}>
              {r.label}
            </span>
            <span style={{
              fontSize: '0.85rem', color: 'var(--text)',
              flex: 1, wordBreak: 'break-all', lineHeight: 1.5,
            }}>
              {r.value}
            </span>
          </div>
        ))}
      </div>

      <div style={{
        background: 'rgba(42,120,214,0.08)',
        border: '1px solid rgba(42,120,214,0.2)',
        borderRadius: '2px',
        padding: '14px 16px',
        fontSize: '0.82rem',
        color: '#6faee8',
        lineHeight: 1.6,
        marginBottom: '1.75rem',
      }}>
        By clicking Submit, you are filing a formal DMCA takedown notice under 17 U.S.C. § 512.
        Misuse of this process may result in legal liability on your part.
      </div>

      <Turnstile onToken={setToken} resetKey={resetKey} />

      <button
        onClick={onSubmit}
        disabled={submitting || !token}
        style={{
          width: '100%',
          padding: '16px',
          background: (submitting || !token) ? 'var(--surface2)' : 'var(--accent-fill)',
          color: (submitting || !token) ? 'var(--text2)' : '#fff',
          border: 'none', borderRadius: '2px',
          fontSize: '1rem', fontWeight: 800,
          cursor: (submitting || !token) ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s',
          letterSpacing: '0.02em',
        }}
      >
        {submitting ? 'Submitting...' : 'Submit DMCA Request'}
      </button>
    </div>
  )
}

// ── Success Screen ─────────────────────────────────────────────────────────────
function SuccessScreen() {
  return (
    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
      <div style={{
        width: 80, height: 80, borderRadius: '2px',
        background: 'rgba(27,175,122,0.12)',
        border: '2px solid rgba(27,175,122,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 1.5rem',
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#1baf7a" strokeWidth="2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text)', marginBottom: '0.75rem' }}>
        Request Submitted
      </h2>
      <p style={{ fontSize: '0.9rem', color: 'var(--text2)', lineHeight: 1.7, maxWidth: '400px', margin: '0 auto 0.75rem' }}>
        Your DMCA takedown request has been received. We take copyright seriously and will review
        your claim within 3-5 business days. Check your email for confirmation.
      </p>
      <p style={{ fontSize: '0.82rem', color: 'var(--text2)', marginBottom: '2rem', opacity: 0.7 }}>
        If you have questions, email us directly at{' '}
        <a href="mailto:dmca@xpengu.com" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
          dmca@xpengu.com
        </a>
      </p>
      <Link href="/" style={{
        display: 'inline-block',
        padding: '12px 28px',
        background: 'var(--surface2)',
        color: 'var(--text)',
        borderRadius: '2px',
        fontSize: '0.875rem', fontWeight: 700,
        textDecoration: 'none',
        border: '1px solid rgba(255,255,255,0.08)',
      }}>
        Back to Home
      </Link>
    </div>
  )
}

// ── Main DMCA Page ─────────────────────────────────────────────────────────────
export default function DMCAPage() {
  const [token, setToken] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [step, setStep] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [error, setError] = useState(null)

  const [data, setData] = useState({
    // Step 1
    name: '', email: '', company: '', country: '',
    // Step 2
    infringingUrl: '', originalWork: '', originalUrl: '', details: '',
    // Step 3
    goodFaith: false, accurate: false, authorized: false, perjury: false,
    signature: '',
  })

  useEffect(() => { setMounted(true) }, [])

  const canNext = () => {
    if (step === 0) return data.name.trim() && data.email.trim() && data.country.trim()
    if (step === 1) return data.infringingUrl.trim() && data.originalWork.trim()
    if (step === 2) return data.goodFaith && data.accurate && data.authorized && data.perjury && data.signature.trim()
    return true
  }

  const handleSubmit = async () => {
    if (!token) return
    setSubmitting(true)
    setError(null)
    let ok = false
    let msg = ''
    try {
      const res = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'dmca', token, ...data }),
      })
      const j = await res.json().catch(() => ({}))
      ok = res.ok && j.ok
      if (!ok) msg = j.error || ''
    } catch (err) {
      ok = false
    }
    setToken('')
    setResetKey((k) => k + 1)
    if (!ok) {
      setError(msg || 'Something went wrong. Please try again or email dmca@xpengu.com directly.')
      setSubmitting(false)
      return
    }
    setSubmitted(true)
    setSubmitting(false)
  }

  if (!mounted) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', paddingBottom: '6rem' }}>

      {/* Hero banner */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '3rem 1.5rem 2.5rem',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: 'rgba(255,61,61,0.1)',
          border: '1px solid rgba(255,61,61,0.2)',
          borderRadius: '2px',
          padding: '5px 14px',
          marginBottom: '1rem',
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ff6b6b" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#ff6b6b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            DMCA Takedown
          </span>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
          Copyright Infringement Notice
        </h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text2)', maxWidth: '560px', margin: '0 auto', lineHeight: 1.7 }}>
          xPengu respects intellectual property rights. If you believe content on our platform
          infringes your copyright, submit a formal DMCA takedown request below.
        </p>
      </div>

      {/* Form container */}
      <div style={{ maxWidth: '640px', margin: '3rem auto 0', padding: '0 1.5rem' }}>

        {submitted ? (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '2px',
            padding: '3rem 2rem',
          }}>
            <SuccessScreen />
          </div>
        ) : (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '2px',
            padding: '2.5rem 2rem',
          }}>
            <StepIndicator current={step} />

            {step === 0 && <Step1 data={data} setData={setData} />}
            {step === 1 && <Step2 data={data} setData={setData} />}
            {step === 2 && <Step3 data={data} setData={setData} />}
            {step === 3 && <Step4 data={data} onSubmit={handleSubmit} submitting={submitting} token={token} setToken={setToken} resetKey={resetKey} />}

            {error && (
              <div style={{
                marginTop: '1rem',
                background: 'rgba(255,61,61,0.08)',
                border: '1px solid rgba(255,61,61,0.2)',
                borderRadius: '2px',
                padding: '12px 16px',
                fontSize: '0.85rem',
                color: '#ff6b6b',
              }}>
                {error}
              </div>
            )}

            {/* Navigation buttons */}
            {step < 3 && (
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginTop: '2rem',
              }}>
                {step > 0 ? (
                  <button
                    onClick={() => setStep(s => s - 1)}
                    style={{
                      padding: '10px 22px',
                      background: 'transparent',
                      color: 'var(--text2)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '2px',
                      fontSize: '0.875rem', fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Back
                  </button>
                ) : <div />}

                <button
                  onClick={() => setStep(s => s + 1)}
                  disabled={!canNext()}
                  style={{
                    padding: '10px 28px',
                    background: canNext() ? 'var(--accent-fill)' : 'var(--surface2)',
                    color: canNext() ? '#fff' : 'var(--text2)',
                    border: 'none', borderRadius: '2px',
                    fontSize: '0.875rem', fontWeight: 800,
                    cursor: canNext() ? 'pointer' : 'not-allowed',
                    transition: 'all 0.15s',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  Continue
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Legal footer note */}
        {!submitted && (
          <p style={{
            textAlign: 'center', fontSize: '0.75rem',
            color: 'var(--text2)', marginTop: '1.5rem',
            lineHeight: 1.6, opacity: 0.7,
          }}>
            Abusing the DMCA process to remove non-infringing content is illegal and may expose you to legal liability.
            For general questions, contact{' '}
            <a href="mailto:legal@xpengu.com" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
              adminofxpengu@proton.me
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
