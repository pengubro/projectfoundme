// Ad slots: configured in Admin, Ads (the table is ad_slots). Server only.
// Snippets stay on the server until the visitor's browser asks for one slot.

import { createClient } from '@supabase/supabase-js'
import { cached } from '@/lib/feed'

// Until there is a cookie-consent banner, no ads in the EEA, UK or Switzerland.
export const NO_ADS_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
])

export function getAdSlots() {
  return cached('ads:slots:v1', 60, async () => {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) return {}
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await db.from('ad_slots').select('*').eq('enabled', true)
    if (error) return {}
    const out = {}
    for (const r of data || []) {
      if (r.snippet && r.snippet.trim()) out[r.slot] = { w: r.width, h: r.height, device: r.device, snippet: r.snippet }
    }
    return out
  })
}

// What the page needs to reserve space (no snippets)
export async function getAdConfig() {
  try {
    const all = await getAdSlots()
    const out = {}
    for (const [k, v] of Object.entries(all || {})) out[k] = { w: v.w, h: v.h }
    return out
  } catch (e) {
    return {}
  }
}
