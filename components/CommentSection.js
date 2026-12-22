'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { MessageSquare, Send, Trash2, Reply, ChevronDown } from 'lucide-react'

export default function CommentSection({ videoId, currentUser }) {
  const supabase = createClient()
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [replyTo, setReplyTo] = useState(null) // { id, username }
  const [replyText, setReplyText] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showReplies, setShowReplies] = useState({})

  useEffect(() => {
    fetchComments()
  }, [videoId])

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id, content, created_at, parent_id, user_id
      `)
      .eq('video_id', videoId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })

    if (!error && data) {
      // Names and avatars come from the public view (it never exposes admin/premium flags)
      const ids = [...new Set(data.map(c => c.user_id).filter(Boolean))]
      const byId = {}
      if (ids.length) {
        const { data: people } = await supabase
          .from('public_profiles')
          .select('id, username, avatar_url')
          .in('id', ids)
        ;(people || []).forEach(p => { byId[p.id] = p })
      }
      const all = data.map(c => ({ ...c, profiles: byId[c.user_id] || null }))

      // Separate top-level and replies
      const topLevel = all.filter(c => !c.parent_id)
      const replies = all.filter(c => c.parent_id)

      // Attach replies to their parents
      const withReplies = topLevel.map(c => ({
        ...c,
        replies: replies.filter(r => r.parent_id === c.id),
      }))

      setComments(withReplies)
    }
    setLoading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!currentUser) return
    if (!newComment.trim()) return
    setSubmitting(true)

    const { error } = await supabase.from('comments').insert({
      video_id: videoId,
      user_id: currentUser.id,
      content: newComment.trim(),
      parent_id: null,
    })

    if (!error) {
      setNewComment('')
      await fetchComments()
    }
    setSubmitting(false)
  }

  const handleReply = async (e) => {
    e.preventDefault()
    if (!currentUser || !replyTo || !replyText.trim()) return
    setSubmitting(true)

    const { error } = await supabase.from('comments').insert({
      video_id: videoId,
      user_id: currentUser.id,
      content: replyText.trim(),
      parent_id: replyTo.id,
    })

    if (!error) {
      setReplyText('')
      setReplyTo(null)
      await fetchComments()
    }
    setSubmitting(false)
  }

  const handleDelete = async (commentId) => {
    if (!currentUser) return
    await supabase
      .from('comments')
      .update({ is_deleted: true })
      .eq('id', commentId)
      .eq('user_id', currentUser.id)
    await fetchComments()
  }

  const timeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`
    return new Date(dateStr).toLocaleDateString()
  }

  const Avatar = ({ username, size = 36 }) => (
    <div style={{
      width: size, height: size, borderRadius: '2px', flexShrink: 0,
      background: `hsl(${username?.charCodeAt(0) * 13 % 360}, 60%, 35%)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, color: '#fff',
      textTransform: 'uppercase',
    }}>
      {username?.[0] || '?'}
    </div>
  )

  const CommentInput = ({ value, onChange, onSubmit, placeholder, submitting, onCancel }) => (
    <form onSubmit={onSubmit} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
      {currentUser && <Avatar username={currentUser.username} size={32} />}
      <div style={{ flex: 1 }}>
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={currentUser ? placeholder : 'Sign in to comment'}
          disabled={!currentUser}
          rows={2}
          style={{
            width: '100%', padding: '0.75rem 1rem',
            background: 'var(--surface2)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '2px',
            color: 'var(--text)',
            fontSize: '0.9rem',
            resize: 'vertical',
            outline: 'none',
            fontFamily: 'inherit',
            transition: 'border-color 0.2s',
            opacity: currentUser ? 1 : 0.5,
          }}
          onFocus={e => e.target.style.borderColor = 'rgba(255,61,61,0.4)'}
          onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
        />
        {value.trim() && (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', justifyContent: 'flex-end' }}>
            {onCancel && (
              <button type="button" onClick={onCancel} style={{
                padding: '0.4rem 0.85rem', borderRadius: '2px',
                background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
                color: 'var(--text2)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600,
              }}>
                Cancel
              </button>
            )}
            <button type="submit" disabled={submitting} style={{
              padding: '0.4rem 0.85rem', borderRadius: '2px',
              background: 'var(--accent-fill)', border: 'none',
              color: '#fff', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: '0.35rem',
              opacity: submitting ? 0.6 : 1,
            }}>
              <Send size={12} />
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        )}
      </div>
    </form>
  )

  return (
    <div style={{ marginTop: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
        <MessageSquare size={18} color="var(--accent)" />
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text)' }}>
          {loading ? 'Comments' : `${comments.reduce((acc, c) => acc + 1 + c.replies.length, 0)} Comments`}
        </h2>
      </div>

      {/* New comment input */}
      <div style={{ marginBottom: '2rem' }}>
        <CommentInput
          value={newComment}
          onChange={setNewComment}
          onSubmit={handleSubmit}
          placeholder="What did you think?"
          submitting={submitting}
        />
        {!currentUser && (
          <p style={{ fontSize: '0.8rem', color: 'var(--text2)', marginTop: '0.5rem' }}>
            <a href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>Sign in</a> to join the conversation.
          </p>
        )}
      </div>

      {/* Comments list */}
      {loading ? (
        <div style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Loading comments...</div>
      ) : comments.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '2.5rem',
          background: 'var(--surface)',
          borderRadius: '2px',
          border: '1px solid rgba(255,255,255,0.05)',
        }}>
          <MessageSquare size={32} color="var(--text2)" style={{ marginBottom: '0.75rem', opacity: 0.4 }} />
          <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>Nobody has said anything yet. Go first.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {comments.map(comment => (
            <div key={comment.id}>
              {/* Top-level comment */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <Avatar username={comment.profiles?.username} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)' }}>
                      {comment.profiles?.username || 'deleted'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
                      {timeAgo(comment.created_at)}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text)', lineHeight: 1.6, marginBottom: '0.5rem' }}>
                    {comment.content}
                  </p>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {currentUser && (
                      <button
                        onClick={() => setReplyTo(replyTo?.id === comment.id ? null : { id: comment.id, username: comment.profiles?.username })}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text2)', fontSize: '0.78rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: '0.3rem', padding: 0,
                        }}
                      >
                        <Reply size={12} /> Reply
                      </button>
                    )}
                    {currentUser?.id === comment.user_id && (
                      <button
                        onClick={() => handleDelete(comment.id)}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text2)', fontSize: '0.78rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: '0.3rem', padding: 0,
                        }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    )}
                    {comment.replies.length > 0 && (
                      <button
                        onClick={() => setShowReplies(prev => ({ ...prev, [comment.id]: !prev[comment.id] }))}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--accent)', fontSize: '0.78rem', fontWeight: 700,
                          display: 'flex', alignItems: 'center', gap: '0.3rem', padding: 0,
                        }}
                      >
                        <ChevronDown size={12} style={{
                          transform: showReplies[comment.id] ? 'rotate(180deg)' : 'rotate(0)',
                          transition: 'transform 0.2s',
                        }} />
                        {showReplies[comment.id] ? 'Hide' : `${comment.replies.length}`} {comment.replies.length === 1 ? 'reply' : 'replies'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Reply input */}
              {replyTo?.id === comment.id && (
                <div style={{ marginLeft: '3rem', marginTop: '0.75rem' }}>
                  <CommentInput
                    value={replyText}
                    onChange={setReplyText}
                    onSubmit={handleReply}
                    placeholder={`Reply to ${replyTo.username}...`}
                    submitting={submitting}
                    onCancel={() => { setReplyTo(null); setReplyText('') }}
                  />
                </div>
              )}

              {/* Replies */}
              {showReplies[comment.id] && comment.replies.length > 0 && (
                <div style={{
                  marginLeft: '3rem', marginTop: '0.75rem',
                  display: 'flex', flexDirection: 'column', gap: '1rem',
                  paddingLeft: '1rem',
                  borderLeft: '2px solid rgba(255,255,255,0.06)',
                }}>
                  {comment.replies.map(reply => (
                    <div key={reply.id} style={{ display: 'flex', gap: '0.75rem' }}>
                      <Avatar username={reply.profiles?.username} size={28} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginBottom: '0.3rem' }}>
                          <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text)' }}>
                            {reply.profiles?.username || 'deleted'}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>
                            {timeAgo(reply.created_at)}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text)', lineHeight: 1.6 }}>
                          {reply.content}
                        </p>
                        {currentUser?.id === reply.user_id && (
                          <button
                            onClick={() => handleDelete(reply.id)}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              color: 'var(--text2)', fontSize: '0.75rem', fontWeight: 600,
                              display: 'flex', alignItems: 'center', gap: '0.3rem',
                              padding: 0, marginTop: '0.3rem',
                            }}
                          >
                            <Trash2 size={11} /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
