// The civic ladder every spot climbs, from the city's participation rules for the Dreta de l'Eixample
// (docs/civic-routes.md): a petition at 25 voices, then the neighbourhood council, the district council
// agenda and a public hearing. Colours from Valky's prototype.
import type { Category, Spot } from './types'

export const STEPS = [
  { at: 25, name: 'a petition', label: 'Petition', color: '#F4A6B8',
    note: 'At 25 it becomes a formal petition to the Eixample District, signed by name. The district has 3 months to answer.' },
  { at: 450, name: 'the neighbourhood council', label: 'Council', color: '#F6C76B',
    note: 'At 450, residents can call a neighbourhood council session on it, which the district has to hold within 30 days. Signatures count from people registered in Barcelona, collected on decidim.barcelona.' },
  { at: 1300, name: 'the council agenda', label: 'Plenary', color: '#8FD3B0',
    note: 'At 1,300 it goes on the agenda of the next district plenary session. Signatures count from people registered in the Eixample, collected on decidim.barcelona.' },
  { at: 2600, name: 'a public hearing', label: 'Hearing', color: '#9DB8F5',
    note: 'At 2,600 the district has to hold a public hearing on it within 30 days. Signatures count from people registered in the Eixample, collected on decidim.barcelona.' },
]

// How long the city typically takes to close a request of this kind in the Eixample: the median days from
// opening to closing in the city's IRIS open data for 2025 (Eixample incidents, computed 2026-12-04).
export const CITY_DAYS: Partial<Record<Category, { days: number; what: string }>> = {
  lighting: { days: 2, what: 'street-lighting requests' },
  litter: { days: 3, what: 'street-cleaning requests' },
  vandalism: { days: 4, what: 'graffiti requests' },
  fallen_tree: { days: 3, what: 'tree requests' },
  repair: { days: 2, what: 'road repair requests' },
}
export const FIXED_COLOR = '#0B7A53'
export const REPAIR_COLOR = '#9DB8F5'

// Repairs go to the city's own incident service; the rest are changes neighbours want.
export const FIX_CATEGORIES: Category[] = ['lighting', 'litter', 'vandalism', 'fallen_tree', 'repair']
export const isFix = (c: Category) => FIX_CATEGORIES.includes(c)

// Where a spot stands: the next step, how far along it is, and a line to show.
export function progress(spot: Pick<Spot, 'report_count' | 'status' | 'category'>) {
  const n = spot.report_count
  if (spot.status === 'fixed') return { pct: 100, color: FIXED_COLOR, label: 'Fixed by the city' }
  // Repairs go to the city's incident service, where one report is enough: no ladder to climb.
  if (isFix(spot.category)) return { pct: 100, color: REPAIR_COLOR, label: "For the city's repair service" }
  const next = STEPS.find((s) => n < s.at) ?? STEPS[STEPS.length - 1]
  const pct = Math.min(100, Math.round((n / next.at) * 100))
  return { pct, color: next.color, label: `${n} of ${next.at.toLocaleString('en')} for ${next.name}` }
}


export const CATEGORY_EMOJI: Record<Category, string> = {
  crossing: '🚸', bike_lane: '🚲', lighting: '💡', litter: '🗑️', vandalism: '🎨', fallen_tree: '🌳', repair: '🚧', other: '📍',
}

// Placeholder photos by category, from Wikimedia Commons (credits in public/photos/CREDITS.txt).
export const CATEGORY_PHOTO: Record<Category, string> = {
  crossing: '/photos/pas.jpg', bike_lane: '/photos/vorera.jpg', lighting: '/photos/fanal.jpg', litter: '/photos/cont.jpg',
  vandalism: '/photos/banc.jpg', fallen_tree: '/photos/arbres.jpg', repair: '/photos/sot-hero.jpg', other: '/photos/aigua.jpg',
}
