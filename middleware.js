import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

const NEEDS_AUTH_CHECK = ['/submit', '/profile', '/playlists', '/admin', '/login', '/register']

export async function middleware(request) {
  // Public pages (home, videos, legal) need no login check, so visitors there
  // cost zero database calls. This is what keeps big traffic cheap.
  const path = request.nextUrl.pathname
  if (!NEEDS_AUTH_CHECK.some((r) => path.startsWith(r))) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refreshes the session cookie when needed. This is what keeps you logged in.
  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Redirects must carry the refreshed cookies, otherwise the refresh is lost and you get logged out
  const redirectTo = (url) => {
    const res = NextResponse.redirect(url)
    response.cookies.getAll().forEach((c) => res.cookies.set(c))
    return res
  }

  // Must be logged in
  const protectedRoutes = ['/submit', '/profile', '/playlists']
  if (protectedRoutes.some((r) => pathname.startsWith(r)) && !user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return redirectTo(loginUrl)
  }

  // Admin only
  if (pathname.startsWith('/admin')) {
    if (!user) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', pathname)
      return redirectTo(loginUrl)
    }
    const { data: profile } = await supabase
      .from('profiles').select('is_admin').eq('id', user.id).single()
    if (!profile?.is_admin) return redirectTo(new URL('/', request.url))
  }

  // Already signed in, skip login and register
  if (['/login', '/register'].some((r) => pathname.startsWith(r)) && user) {
    const next = request.nextUrl.searchParams.get('next')
    const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
    return redirectTo(new URL(dest, request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)',
  ],
}
