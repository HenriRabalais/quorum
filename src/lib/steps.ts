// The civic ladder every spot climbs, from the city's participation rules for the Dreta de l'Eixample
// (docs/civic-routes.md): a petition at 25 voices, then the neighbourhood council, the district council
// agenda and a public hearing. Colours from Valky's prototype.
import type { Category, Spot } from './types'

export const STEPS = [
  { at: 25, name: 'a petition', color: '#F4A6B8' },
  { at: 450, name: 'the neighbourhood council', color: '#F6C76B' },
  { at: 1300, name: 'the council agenda', color: '#8FD3B0' },
  { at: 2600, name: 'a public hearing', color: '#9DB8F5' },
]
export const FIXED_COLOR = '#0B7A53'

// Where a spot stands: the next step, how far along it is, and a line to show.
export function progress(spot: Pick<Spot, 'report_count' | 'status'>) {
  const n = spot.report_count
  if (spot.status === 'fixed') return { pct: 100, color: FIXED_COLOR, label: 'Fixed by the city' }
  const next = STEPS.find((s) => n < s.at) ?? STEPS[STEPS.length - 1]
  const pct = Math.min(100, Math.round((n / next.at) * 100))
  return { pct, color: next.color, label: `${n} of ${next.at.toLocaleString('en')} for ${next.name}` }
}

// Repairs go to the city's own incident service; the rest are changes neighbours want.
export const FIX_CATEGORIES: Category[] = ['lighting', 'litter', 'vandalism', 'fallen_tree', 'repair']
export const isFix = (c: Category) => FIX_CATEGORIES.includes(c)

export const CATEGORY_EMOJI: Record<Category, string> = {
  crossing: '🚸', bike_lane: '🚲', lighting: '💡', litter: '🗑️', vandalism: '🎨', fallen_tree: '🌳', repair: '🚧', other: '📍',
}

// Placeholder photos by category, from Wikimedia Commons (credits in public/photos/CREDITS.txt).
export const CATEGORY_PHOTO: Record<Category, string> = {
  crossing: '/photos/pas.jpg', bike_lane: '/photos/vorera.jpg', lighting: '/photos/fanal.jpg', litter: '/photos/cont.jpg',
  vandalism: '/photos/banc.jpg', fallen_tree: '/photos/arbres.jpg', repair: '/photos/sot.jpg', other: '/photos/aigua.jpg',
}
