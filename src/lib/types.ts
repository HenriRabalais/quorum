// The shared data contract. Matches supabase/schema.sql: change both together.

export const CATEGORIES = ['crossing', 'bike_lane', 'lighting', 'litter', 'vandalism', 'fallen_tree', 'repair', 'other'] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  crossing: 'Crossings',
  bike_lane: 'Bike lanes',
  lighting: 'Lighting',
  litter: 'Litter',
  vandalism: 'Vandalism',
  fallen_tree: 'Fallen trees',
  repair: 'Repairs',
  other: 'Other',
}

export type SpotStatus = 'open' | 'drafting' | 'sent' | 'seen' | 'scheduled' | 'fixed'
export type ReportKind = 'photo' | 'voice' | 'text'

export interface Citizen {
  id: string
  display_name: string
}

// A row of the spots_with_counts view: the map and feed read from this.
export interface Spot {
  id: string
  title: string
  category: Category
  lat: number
  lng: number
  radius_m: number
  threshold: number
  status: SpotStatus
  report_count: number
  voice_count: number
  photo_count: number
  text_count: number
  last_report_at: string | null
  created_at: string
}

export interface Report {
  id: string
  spot_id: string
  author_id: string | null
  kind: ReportKind
  media_url: string | null
  transcript: string | null
  text: string | null
  lat: number
  lng: number
  category: Category
  created_at: string
}

export interface Proposal {
  id: string
  spot_id: string
  department: string | null
  title: string
  summary: string
  asks: string[]
  evidence: {
    voice?: number
    photo?: number
    text?: number
    // The city's own IRIS records near the spot, from its open data.
    city?: { total: number; by_area: Record<string, number>; period: string; radius_m: number }
  }
  letter: string | null
  status: 'draft' | 'sent'
  sent_at: string | null
  created_at: string
}

// A repair filed with the city's incident service (IRIS), which has no API: a neighbour files it through the
// city's own channels and adds the tracking number the city gives back.
export interface CityTicket {
  spot_id: string
  code: string
  filed_at: string
}
