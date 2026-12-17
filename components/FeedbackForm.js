'use client';

import { useState, useEffect } from 'react';
import Turnstile from '@/components/Turnstile';

export default function FeedbackForm() {
  const [type, setType] = useState('general');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(null); // null | 'loading' | 'success' | 'error'
  const [mounted, setMounted] = useState(false);

  const [token, setToken] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [armed, setArmed] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim() || !token) return;

    setStatus('loading');
    setErrMsg('');

    let ok = false;
    try {
      const res = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'feedback', type, message: message.trim(), token }),
      });
      const j = await res.json().catch(() => ({}));
      ok = res.ok && j.ok;
      if (!ok) setErrMsg(j.error || '');
    } catch (err) {
      ok = false;
    }

    setToken('');
    setResetKey((k) => k + 1);

    if (!ok) {
      setStatus('error');
    } else {
      setStatus('success');
      setMessage('');
      setType('general');
    }
  }

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--surface2)',
      borderRadius: '16px',
      padding: '32px',
      maxWidth: '560px',
      margin: '0 auto',
    }}>
      <h2 style={{
        color: 'var(--text)',
        fontSize: '1.4rem',
        fontWeight: '700',
        marginBottom: '8px',
      }}>
        Send Feedback
      </h2>
      <p style={{
        color: 'var(--text2)',
        fontSize: '0.9rem',
        marginBottom: '24px',
      }}>
        Got a bug? A suggestion? Just vibing and want to say something? We read everything.
      </p>

      {status === 'success' && (
        <div style={{
          background: 'rgba(34,197,94,0.1)',
          border: '1px solid rgba(34,197,94,0.3)',
          borderRadius: '10px',
          padding: '12px 16px',
          color: '#22c55e',
          marginBottom: '20px',
          fontSize: '0.9rem',
        }}>
          Feedback sent. You are built different. Thank you.
        </div>
      )}

      {status === 'error' && (
        <div style={{
          background: 'rgba(239,68,68,0.1)',
          border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: '10px',
          padding: '12px 16px',
          color: '#ef4444',
          marginBottom: '20px',
          fontSize: '0.9rem',
        }}>
          {errMsg || 'Something went wrong. Try again.'}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Type selector */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{
            display: 'block',
            color: 'var(--text2)',
            fontSize: '0.85rem',
            marginBottom: '8px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            Type
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['general', 'bug', 'suggestion', 'complaint'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                style={{
                  padding: '6px 16px',
                  borderRadius: '999px',
                  border: '1px solid',
                  borderColor: type === t ? 'var(--accent)' : 'var(--surface2)',
                  background: type === t ? 'var(--accent)' : 'transparent',
                  color: type === t ? '#fff' : 'var(--text2)',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  fontWeight: type === t ? '600' : '400',
                  transition: 'all 0.15s',
                  textTransform: 'capitalize',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Message */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            color: 'var(--text2)',
            fontSize: '0.85rem',
            marginBottom: '8px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            Message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onFocus={() => setArmed(true)}
            maxLength={2000}
            placeholder="Tell us what's on your mind..."
            rows={5}
            required
            style={{
              width: '100%',
              background: 'var(--background)',
              border: '1px solid var(--surface2)',
              borderRadius: '10px',
              padding: '12px 16px',
              color: 'var(--text)',
              fontSize: '0.95rem',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {armed && <Turnstile onToken={setToken} resetKey={resetKey} />}

        <button
          type="submit"
          disabled={status === 'loading' || !message.trim() || !token}
          style={{
            width: '100%',
            padding: '14px',
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: '10px',
            fontSize: '1rem',
            fontWeight: '700',
            cursor: status === 'loading' ? 'not-allowed' : 'pointer',
            opacity: status === 'loading' ? 0.7 : 1,
            transition: 'opacity 0.15s',
          }}
        >
          {status === 'loading' ? 'Sending...' : 'Send Feedback'}
        </button>
      </form>
    </div>
  );
}
