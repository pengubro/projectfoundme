// XPenguLogo.js — drop this anywhere in your project
// Usage: <XPenguLogo size="navbar" /> or <XPenguLogo size="hero" /> or <XPenguLogo size="icon" />

export default function XPenguLogo({ size = 'navbar', className = '' }) {
  if (size === 'icon') {
    // Pure icon — for favicon bg, small spaces
    return (
      <svg width="32" height="32" viewBox="0 0 64 64" fill="none"
        xmlns="http://www.w3.org/2000/svg" className={className}>
        {/* Crown */}
        <path d="M20 22 L23 13 L28 20 L32 10 L36 20 L41 13 L44 22Z"
          fill="url(#cr)" />
        <rect x="20" y="21" width="24" height="3.5" rx="1.75"
          fill="url(#cr)" />
        {/* Body */}
        <ellipse cx="32" cy="40" rx="18" ry="22"
          fill="url(#bd)" stroke="#ff3d3d" strokeWidth="1.5" />
        {/* Belly */}
        <ellipse cx="32" cy="43" rx="11" ry="15" fill="url(#bl)" />
        {/* Wings */}
        <path d="M15 34 Q7 40 9 52 Q14 58 19 50 Q17 40 20 35Z"
          fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
        <path d="M49 34 Q57 40 55 52 Q50 58 45 50 Q47 40 44 35Z"
          fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
        {/* Feet */}
        <ellipse cx="24" cy="61" rx="7" ry="2.5"
          fill="#ff9500" transform="rotate(-15 24 61)" />
        <ellipse cx="40" cy="61" rx="7" ry="2.5"
          fill="#ff9500" transform="rotate(15 40 61)" />
        {/* Eyes */}
        <circle cx="24" cy="31" r="6" fill="white" />
        <circle cx="40" cy="31" r="6" fill="white" />
        <circle cx="25.5" cy="32" r="3.5" fill="#111" />
        <circle cx="41.5" cy="32" r="3.5" fill="#111" />
        <circle cx="27" cy="30.5" r="1.3" fill="white" />
        <circle cx="43" cy="30.5" r="1.3" fill="white" />
        {/* Beak */}
        <path d="M27 39 L32 36 L37 39 L32 44Z" fill="#ff9500" />
        <defs>
          <linearGradient id="bd" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2d2d2d" />
            <stop offset="100%" stopColor="#0f0f0f" />
          </linearGradient>
          <linearGradient id="bl" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eeeeee" />
            <stop offset="100%" stopColor="#cccccc" />
          </linearGradient>
          <linearGradient id="cr" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff5555" />
            <stop offset="100%" stopColor="#cc2200" />
          </linearGradient>
        </defs>
      </svg>
    )
  }

  if (size === 'hero') {
    // Large — for AgeGate and login/register pages
    return (
      <div className={className} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <svg width="120" height="130" viewBox="0 0 64 70" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{ filter: 'drop-shadow(0 0 24px rgba(255,61,61,0.35))' }}>
          <defs>
            <linearGradient id="bd-h" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2d2d2d" />
              <stop offset="100%" stopColor="#0f0f0f" />
            </linearGradient>
            <linearGradient id="bl-h" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#eeeeee" />
              <stop offset="100%" stopColor="#cccccc" />
            </linearGradient>
            <linearGradient id="cr-h" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff5555" />
              <stop offset="100%" stopColor="#cc2200" />
            </linearGradient>
          </defs>
          {/* Crown */}
          <path d="M20 22 L23 13 L28 20 L32 10 L36 20 L41 13 L44 22Z" fill="url(#cr-h)" />
          <rect x="20" y="21" width="24" height="3.5" rx="1.75" fill="url(#cr-h)" />
          {/* Body */}
          <ellipse cx="32" cy="42" rx="18" ry="22" fill="url(#bd-h)" stroke="#ff3d3d" strokeWidth="1.5" />
          {/* Belly */}
          <ellipse cx="32" cy="46" rx="11" ry="15" fill="url(#bl-h)" />
          {/* Wings */}
          <path d="M15 36 Q7 42 9 54 Q14 60 19 52 Q17 42 20 37Z" fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
          <path d="M49 36 Q57 42 55 54 Q50 60 45 52 Q47 42 44 37Z" fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
          {/* Feet */}
          <ellipse cx="24" cy="63" rx="7" ry="2.5" fill="#ff9500" transform="rotate(-15 24 63)" />
          <ellipse cx="40" cy="63" rx="7" ry="2.5" fill="#ff9500" transform="rotate(15 40 63)" />
          {/* Eyes */}
          <circle cx="24" cy="33" r="6" fill="white" />
          <circle cx="40" cy="33" r="6" fill="white" />
          <circle cx="25.5" cy="34" r="3.5" fill="#111" />
          <circle cx="41.5" cy="34" r="3.5" fill="#111" />
          <circle cx="27" cy="32.5" r="1.3" fill="white" />
          <circle cx="43" cy="32.5" r="1.3" fill="white" />
          {/* Beak */}
          <path d="M27 41 L32 38 L37 41 L32 46Z" fill="#ff9500" />
        </svg>
        {/* Wordmark */}
        <div style={{ fontSize: '2.8rem', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
          <span style={{ color: '#ff3d3d' }}>x</span>
          <span style={{ color: '#ffffff' }}>Pengu</span>
        </div>
      </div>
    )
  }

  // Default: navbar size
  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <svg width="30" height="34" viewBox="0 0 64 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bd-n" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2d2d2d" />
            <stop offset="100%" stopColor="#0f0f0f" />
          </linearGradient>
          <linearGradient id="bl-n" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eeeeee" />
            <stop offset="100%" stopColor="#cccccc" />
          </linearGradient>
          <linearGradient id="cr-n" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff5555" />
            <stop offset="100%" stopColor="#cc2200" />
          </linearGradient>
        </defs>
        {/* Crown */}
        <path d="M20 22 L23 13 L28 20 L32 10 L36 20 L41 13 L44 22Z" fill="url(#cr-n)" />
        <rect x="20" y="21" width="24" height="3.5" rx="1.75" fill="url(#cr-n)" />
        {/* Body */}
        <ellipse cx="32" cy="42" rx="18" ry="22" fill="url(#bd-n)" stroke="#ff3d3d" strokeWidth="1.5" />
        {/* Belly */}
        <ellipse cx="32" cy="46" rx="11" ry="15" fill="url(#bl-n)" />
        {/* Wings */}
        <path d="M15 36 Q7 42 9 54 Q14 60 19 52 Q17 42 20 37Z" fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
        <path d="M49 36 Q57 42 55 54 Q50 60 45 52 Q47 42 44 37Z" fill="#1a1a1a" stroke="#ff3d3d" strokeWidth="1" />
        {/* Feet */}
        <ellipse cx="24" cy="63" rx="7" ry="2.5" fill="#ff9500" transform="rotate(-15 24 63)" />
        <ellipse cx="40" cy="63" rx="7" ry="2.5" fill="#ff9500" transform="rotate(15 40 63)" />
        {/* Eyes */}
        <circle cx="24" cy="33" r="6" fill="white" />
        <circle cx="40" cy="33" r="6" fill="white" />
        <circle cx="25.5" cy="34" r="3.5" fill="#111" />
        <circle cx="41.5" cy="34" r="3.5" fill="#111" />
        <circle cx="27" cy="32.5" r="1.3" fill="white" />
        <circle cx="43" cy="32.5" r="1.3" fill="white" />
        {/* Beak */}
        <path d="M27 41 L32 38 L37 41 L32 46Z" fill="#ff9500" />
      </svg>
      {/* Wordmark — x and Pengu in same element, zero drift possible */}
      <span style={{ fontSize: '1.25rem', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1 }}>
        <span style={{ color: '#ff3d3d' }}>x</span>
        <span style={{ color: '#ffffff' }}>Pengu</span>
      </span>
    </div>
  )
}