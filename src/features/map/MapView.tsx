// Owner: Valky (design), built from the prototype in prototype/App.dc.html. The map home: every spot as a
// pin whose ring fills towards its next civic step, filters, and the list of what neighbours want most.
import { useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Spot } from '../../lib/types'
import { CATEGORY_LABELS } from '../../lib/types'
import { CATEGORY_EMOJI, CATEGORY_PHOTO, isFix, progress } from '../../lib/steps'

const CENTER: [number, number] = [41.3955, 2.1655] // Eixample, Barcelona
const RING = 2 * Math.PI * 21

function pinIcon(spot: Spot) {
  const p = progress(spot)
  const dash = `${((RING * p.pct) / 100).toFixed(1)} ${RING.toFixed(1)}`
  return L.divIcon({
    className: 'pin',
    iconSize: [52, 52],
    iconAnchor: [26, 26],
    html: `<div class="pin-body">
      <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="21" fill="#fff" stroke="#E6E9ED" stroke-width="4"/>
        <circle cx="26" cy="26" r="21" fill="none" stroke="${p.color}" stroke-width="4" stroke-linecap="round"
          stroke-dasharray="${dash}" transform="rotate(-90 26 26)"/>
      </svg>
      <span class="pin-emoji">${CATEGORY_EMOJI[spot.category]}</span>
      <span class="pin-badge">${spot.report_count}</span>
    </div>`,
  })
}

type Filter = 'all' | 'fix' | 'change'
type Sort = 'popular' | 'recent'

export function MapView({ spots, onOpen }: { spots: Spot[]; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('popular')
  const [showAll, setShowAll] = useState(false)

  const shown = useMemo(
    () => spots.filter((s) => filter === 'all' || (filter === 'fix') === isFix(s.category)),
    [spots, filter],
  )
  const list = useMemo(
    () =>
      shown
        .slice()
        .sort((a, b) =>
          sort === 'popular'
            ? b.report_count - a.report_count
            : (b.last_report_at ?? b.created_at).localeCompare(a.last_report_at ?? a.created_at),
        ),
    [shown, sort],
  )
  const top = spots.filter((s) => !isFix(s.category) && s.status !== 'fixed').sort((a, b) => b.report_count - a.report_count)[0]

  return (
    <div className="stack">
      <div className="map-wrap">
        <MapContainer center={CENTER} zoom={15} className="map" zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {shown.map((s) => (
            <Marker key={s.id} position={[s.lat, s.lng]} icon={pinIcon(s)} title={`${s.title}. ${progress(s).label}`}
              eventHandlers={{ click: () => onOpen(s.id) }} />
          ))}
        </MapContainer>
        <div className="map-overlay">
          <div className="search-pill">🔍 Dreta de l'Eixample</div>
          <div className="row chips">
            {(
              [
                ['all', 'All'],
                ['fix', '🔧 Fix'],
                ['change', '🌱 Change'],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button key={id} className={`chip ${filter === id ? 'on' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sheet stack">
        <div>
          <h2 className="sheet-title">Dreta de l'Eixample</h2>
          <span className="muted">{showAll ? `${list.length} spots nearby` : 'The change most neighbours want'}</span>
        </div>

        {showAll && (
          <div className="segmented">
            {(
              [
                ['popular', 'Most popular'],
                ['recent', 'Most recent'],
              ] as [Sort, string][]
            ).map(([id, label]) => (
              <button key={id} className={sort === id ? 'on' : ''} onClick={() => setSort(id)}>
                {label}
              </button>
            ))}
          </div>
        )}

        {(showAll ? list : top ? [top] : []).map((s) => (
          <SpotCard key={s.id} spot={s} onOpen={onOpen} />
        ))}

        <button className="link accent" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show less' : `See all ${shown.length} spots nearby`}
        </button>
      </div>
    </div>
  )
}

function SpotCard({ spot, onOpen }: { spot: Spot; onOpen: (id: string) => void }) {
  const p = progress(spot)
  return (
    <button className="spot-card" onClick={() => onOpen(spot.id)}>
      <img src={CATEGORY_PHOTO[spot.category]} alt="" />
      <span className="stack-tight">
        <strong>{spot.title}</strong>
        <span className="muted">
          {CATEGORY_EMOJI[spot.category]} {CATEGORY_LABELS[spot.category]} · {isFix(spot.category) ? 'Fix' : 'Change'}
        </span>
        <span className="bar">
          <span style={{ width: `${p.pct}%`, background: p.color }} />
        </span>
        <span className="muted small">{p.label}</span>
      </span>
    </button>
  )
}
