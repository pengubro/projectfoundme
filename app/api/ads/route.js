import { NextResponse } from 'next/server'
import { getAdSlots, NO_ADS_COUNTRIES } from '@/lib/ads'

// Hands one ad slot's code to the browser, unless ads are off for that slot or region.
export async function GET(request) {
  const url = new URL(request.url)
  const slot = url.searchParams.get('slot') || ''
  const headers = { 'Cache-Control': 'private, max-age=60' }
  if (!/^[a-z0-9_]{1,40}$/.test(slot)) return NextResponse.json({ none: true }, { headers })

  const country = (request.headers.get('CF-IPCountry') || '').toUpperCase()
  if (NO_ADS_COUNTRIES.has(country)) return NextResponse.json({ none: true }, { headers })

  let all = {}
  try { all = await getAdSlots() } catch (e) {}
  const s = all[slot]
  if (!s) return NextResponse.json({ none: true }, { headers })
  return NextResponse.json({ html: s.snippet, w: s.w, h: s.h }, { headers })
}
