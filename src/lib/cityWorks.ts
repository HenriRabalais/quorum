// The city's public works near a spot, with what they cost: Open Data BCN's "Obres a l'espai públic" dataset
// (resource 4e6b3bfe-2f47-4d35-aa7d-3e4bcc930cea), read straight from the city's open API. Each work is a
// polygon; a work counts as nearby when any edge of its outline passes within the radius.

export interface CityWork {
  title: string
  status: 'finished' | 'under way'
  cost: number | null // awarded cost in euros, when the city publishes it
  start: string | null
  end: string | null
  promoter: string
  url: string | null
  distance_m: number
}

const RESOURCE = '4e6b3bfe-2f47-4d35-aa7d-3e4bcc930cea'
const API = 'https://opendata-ajuntament.barcelona.cat/data/api/action/datastore_search_sql'

type Row = Record<string, string | null>
const cache = new Map<string, Promise<Row[]>>()

function districtRows(district: string) {
  if (!cache.has(district)) {
    const sql = `SELECT "titol","estat","pressupost_adjudicacio","data_inici","data_fi","promotor","url_web_obres","geometria_wgs84" FROM "${RESOURCE}" WHERE "nom_districte"='${district}'`
    cache.set(
      district,
      fetch(`${API}?${new URLSearchParams({ sql })}`)
        .then((r) => r.json())
        .then((d) => (d.success ? (d.result.records as Row[]) : [])),
    )
  }
  return cache.get(district)!
}

// Metres from a point to a polygon's outline, on a local flat projection (fine at street scale).
function distanceToOutline(lat: number, lng: number, wkt: string) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180)
  const ky = 111320
  const pts = [...wkt.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map((m) => [(+m[1] - lng) * kx, (+m[2] - lat) * ky])
  let best = Infinity
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const dx = bx - ax
    const dy = by - ay
    const len = dx * dx + dy * dy
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return best
}

export async function cityWorks(lat: number, lng: number, withinM = 150, district = 'Eixample'): Promise<CityWork[]> {
  const rows = await districtRows(district)
  const seen = new Set<string>()
  const works: CityWork[] = []
  for (const r of rows) {
    if (!r.geometria_wgs84) continue
    const d = distanceToOutline(lat, lng, r.geometria_wgs84)
    const title = (r.titol ?? '').trim()
    if (d > withinM || !title || seen.has(title)) continue
    seen.add(title)
    const cost = r.pressupost_adjudicacio ? Number(r.pressupost_adjudicacio) : null
    works.push({
      title,
      status: r.estat === 'En execució' ? 'under way' : 'finished',
      cost: cost && cost > 0 ? cost : null,
      start: r.data_inici,
      end: r.data_fi,
      promoter: r.promotor ?? '',
      url: r.url_web_obres || null,
      distance_m: Math.round(d),
    })
  }
  // Work under way first, then the most recently finished.
  return works.sort((a, b) => (a.status === b.status ? (b.end ?? '').localeCompare(a.end ?? '') : a.status === 'under way' ? -1 : 1))
}

export interface WorkPin {
  title: string
  start: string | null
  end: string | null
  url: string | null
  lat: number
  lng: number
}

// Works the city has under way in the district, each placed at the middle of its outline: the map's
// "In progress" layer, so neighbours can see what's already being done before they report it.
export async function worksUnderWay(district = 'Eixample'): Promise<WorkPin[]> {
  const rows = await districtRows(district)
  const seen = new Set<string>()
  const pins: WorkPin[] = []
  for (const r of rows) {
    const title = (r.titol ?? '').trim()
    if (r.estat !== 'En execució' || !r.geometria_wgs84 || !title || seen.has(title)) continue
    const pts = [...r.geometria_wgs84.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map((m) => [+m[1], +m[2]])
    if (!pts.length) continue
    seen.add(title)
    pins.push({
      title,
      start: r.data_inici,
      end: r.data_fi,
      url: r.url_web_obres || null,
      lng: pts.reduce((s, p) => s + p[0], 0) / pts.length,
      lat: pts.reduce((s, p) => s + p[1], 0) / pts.length,
    })
  }
  return pins
}
