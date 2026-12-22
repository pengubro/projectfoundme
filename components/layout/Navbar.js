'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { createClient } from '@/lib/supabase'
import XPenguLogo from '@/components/xPenguLogo.js'
import {
  Sun, Moon, Menu, X, Crown, LogOut, Upload, User, Shield, Heart, Search
} from 'lucide-react'

function SearchBox({ id, width }) {
  return (
    <form action="/search" method="get" role="search" style={{ display: 'flex', width: width || 'auto' }}>
      <label htmlFor={id} className="sr-only">Search videos</label>
      <input
        id={id} name="q" type="search" placeholder="Search videos" maxLength={60} autoComplete="off"
        style={{ flex: 1, minWidth: 0, padding: '7px 10px', background: 'var(--surface2)', border: '1px solid transparent', borderRight: 'none', borderRadius: '2px 0 0 2px', color: 'var(--text)', fontSize: '0.8rem', outline: 'none' }}
      />
      <button type="submit" aria-label="Search" style={{ padding: '0 10px', background: 'var(--surface2)', border: '1px solid transparent', borderLeft: 'none', borderRadius: '0 2px 2px 0', color: 'var(--text2)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
        <Search size={15} />
      </button>
    </form>
  )
}

export default function Navbar() {
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  const supabase = createClient()

  const [menuOpen, setMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [avatarOpen, setAvatarOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
    const getUser = async () => {
      const { data: { session: current } } = await supabase.auth.getSession()
      const user = current ? current.user : null
      if (user) {
        setUser(user)
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, avatar_url, is_admin, is_premium')
          .eq('id', user.id)
          .single()
        if (profile) setProfile(profile)
      }
    }
    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION') return // already handled above
      if (session?.user) {
        setUser(session.user)
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, avatar_url, is_admin, is_premium')
          .eq('id', session.user.id)
          .single()
        if (profile) setProfile(profile)
      } else {
        setUser(null)
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setAvatarOpen(false)
    setMenuOpen(false)
    router.push('/')
    router.refresh()
  }

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('#avatar-menu')) setAvatarOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const getAvatarColor = (username) => {
    if (!username) return '#ff3d3d'
    return `hsl(${username.charCodeAt(0) * 13 % 360}, 60%, 35%)`
  }

  const AvatarCircle = ({ size = 32 }) => (
    <div style={{
      width: size, height: size, borderRadius: '2px',
      background: profile?.avatar_url ? 'transparent' : getAvatarColor(profile?.username),
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, color: '#fff',
      textTransform: 'uppercase', flexShrink: 0, overflow: 'hidden',
      border: '2px solid rgba(255,255,255,0.1)',
    }}>
      {profile?.avatar_url
        ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : profile?.username?.[0] || '?'
      }
    </div>
  )

  return (
    <nav
      className="sticky top-0 z-40 w-full"
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--surface2)' }}
    >
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">

        {/* Logo */}
        <Link href="/" aria-label="xPengu home" style={{ textDecoration: 'none', display: 'flex' }}>
          <XPenguLogo size="navbar" />
        </Link>

        {/* Desktop Nav links */}
        <div className="hidden md:flex items-center gap-6">
          <Link href="/" style={{ color: 'var(--text2)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
          >
            Home
          </Link>
          {user && (
            <Link href="/submit" style={{ color: 'var(--text2)', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text2)'}
            >
              <Upload size={14} /> Submit
            </Link>
          )}
          <Link href="/premium" style={{ color: 'var(--premium)', fontSize: '0.875rem', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Crown size={14} /> Premium
          </Link>
          {/* Donate link */}
          <Link href="/donate" style={{
            color: '#ff6b6b', fontSize: '0.875rem', fontWeight: 700,
            textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px',
            padding: '5px 12px', borderRadius: '2px',
            background: 'rgba(255,61,61,0.08)',
            border: '1px solid rgba(255,61,61,0.2)',
            transition: 'all 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,61,61,0.15)'; e.currentTarget.style.borderColor = 'rgba(255,61,61,0.4)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,61,61,0.08)'; e.currentTarget.style.borderColor = 'rgba(255,61,61,0.2)' }}
          >
            <Heart size={13} fill="currentColor" /> Support
          </Link>
          <SearchBox id="nav-search" width="190px" />
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            style={{
              padding: '6px', borderRadius: '2px', border: 'none', cursor: 'pointer',
              background: 'var(--surface2)', color: 'var(--text)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'transform 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            {mounted
              ? theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />
              : <span style={{ width: 16, height: 16, display: 'inline-block' }} />
            }
          </button>

          {/* Logged out */}
          {mounted && !user && (
            <>
              <Link href="/login" className="hidden md:block" style={{
                padding: '6px 16px', borderRadius: '2px', fontSize: '0.875rem',
                fontWeight: 600, textDecoration: 'none', color: 'var(--text)',
                background: 'var(--surface2)', transition: 'all 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                Login
              </Link>
              <Link href="/register" className="hidden md:block" style={{
                padding: '6px 16px', borderRadius: '2px', fontSize: '0.875rem',
                fontWeight: 700, textDecoration: 'none', color: '#fff',
                background: 'var(--accent-fill)', transition: 'all 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                Sign Up
              </Link>
            </>
          )}

          {/* Logged in */}
          {mounted && user && (
            <div id="avatar-menu" style={{ position: 'relative' }}>
              <button
                onClick={() => setAvatarOpen(!avatarOpen)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={avatarOpen}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px', padding: '4px',
                  borderRadius: '2px', transition: 'background 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
                onMouseLeave={e => { if (!avatarOpen) e.currentTarget.style.background = 'none' }}
              >
                <AvatarCircle size={34} />
                {profile?.is_premium && <Crown size={13} color="var(--premium)" />}
              </button>

              {avatarOpen && (
                <div style={{
                  position: 'absolute', top: 'calc(100% + 10px)', right: 0,
                  width: '220px', borderRadius: '2px',
                  background: 'var(--surface)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  boxShadow: 'none',
                  overflow: 'hidden', zIndex: 100,
                }}>
                  <div style={{
                    padding: '14px 16px',
                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex', alignItems: 'center', gap: '10px',
                  }}>
                    <AvatarCircle size={36} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {profile?.username || 'User'}
                      </p>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>
                        {profile?.is_premium ? 'Premium Member' : 'Free Member'}
                      </p>
                    </div>
                  </div>

                  <div style={{ padding: '6px' }}>
                    <DropdownLink href="/profile" icon={<User size={14} />} label="My Profile" onClick={() => setAvatarOpen(false)} />
                    <DropdownLink href="/submit" icon={<Upload size={14} />} label="Submit Video" onClick={() => setAvatarOpen(false)} />
                    <DropdownLink href="/donate" icon={<Heart size={14} />} label="Support Admin" onClick={() => setAvatarOpen(false)} />
                    {!profile?.is_premium && (
                      <DropdownLink href="/premium" icon={<Crown size={14} />} label="Upgrade to Premium" onClick={() => setAvatarOpen(false)} gold />
                    )}
                    {profile?.is_admin && (
                      <DropdownLink href="/admin" icon={<Shield size={14} />} label="Admin Panel" onClick={() => setAvatarOpen(false)} />
                    )}
                  </div>

                  <div style={{ padding: '6px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button
                      onClick={handleLogout}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                        padding: '8px 12px', borderRadius: '2px', border: 'none',
                        background: 'none', cursor: 'pointer', color: '#ff6b6b',
                        fontSize: '0.875rem', fontWeight: 600, textAlign: 'left',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,61,61,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="md:hidden"
            style={{
              padding: '6px', borderRadius: '2px', border: 'none', cursor: 'pointer',
              background: 'var(--surface2)', color: 'var(--text)',
              display: 'flex', alignItems: 'center',
            }}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div style={{
          background: 'var(--surface)',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          padding: '1rem',
          display: 'flex', flexDirection: 'column', gap: '4px',
        }}>
          <div style={{ marginBottom: '8px' }}><SearchBox id="nav-search-m" width="100%" /></div>
          {user && profile && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 12px', marginBottom: '8px',
              background: 'var(--surface2)', borderRadius: '2px',
            }}>
              <AvatarCircle size={36} />
              <div>
                <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)' }}>{profile.username}</p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>{profile.is_premium ? 'Premium Member' : 'Free Member'}</p>
              </div>
            </div>
          )}

          <MobileLink href="/" label="Home" onClick={() => setMenuOpen(false)} />
          {user && <MobileLink href="/submit" label="Submit Video" onClick={() => setMenuOpen(false)} />}
          <MobileLink href="/premium" label="Premium" onClick={() => setMenuOpen(false)} gold />
          <MobileLink href="/donate" label="Support the Admin" onClick={() => setMenuOpen(false)} red />
          {user && <MobileLink href="/profile" label="My Profile" onClick={() => setMenuOpen(false)} />}
          {profile?.is_admin && <MobileLink href="/admin" label="Admin Panel" onClick={() => setMenuOpen(false)} />}
          <MobileLink href="/dmca" label="DMCA" onClick={() => setMenuOpen(false)} />

          {!user ? (
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <Link href="/login" onClick={() => setMenuOpen(false)} style={{
                flex: 1, padding: '10px', borderRadius: '2px', textAlign: 'center',
                background: 'var(--surface2)', color: 'var(--text)',
                fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none',
              }}>
                Login
              </Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} style={{
                flex: 1, padding: '10px', borderRadius: '2px', textAlign: 'center',
                background: 'var(--accent-fill)', color: '#fff',
                fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none',
              }}>
                Sign Up
              </Link>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              style={{
                marginTop: '8px', padding: '10px', borderRadius: '2px',
                background: 'rgba(255,61,61,0.1)', border: '1px solid rgba(255,61,61,0.2)',
                color: '#ff6b6b', fontWeight: 700, fontSize: '0.875rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: '8px',
              }}
            >
              <LogOut size={15} /> Sign Out
            </button>
          )}
        </div>
      )}
    </nav>
  )
}

function DropdownLink({ href, icon, label, onClick, gold }) {
  return (
    <Link href={href} onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: '10px',
      padding: '8px 12px', borderRadius: '2px', textDecoration: 'none',
      color: gold ? 'var(--premium)' : 'var(--text)',
      fontSize: '0.875rem', fontWeight: 600, transition: 'background 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
      onMouseLeave={e => e.currentTarget.style.background = 'none'}
    >
      {icon}{label}
    </Link>
  )
}

function MobileLink({ href, label, onClick, gold, red }) {
  return (
    <Link href={href} onClick={onClick} style={{
      display: 'block', padding: '10px 12px', borderRadius: '2px',
      textDecoration: 'none', fontWeight: 600, fontSize: '0.875rem',
      color: gold ? 'var(--premium)' : red ? '#ff6b6b' : 'var(--text)',
      transition: 'background 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
      onMouseLeave={e => e.currentTarget.style.background = 'none'}
    >
      {label}
    </Link>
  )
}
