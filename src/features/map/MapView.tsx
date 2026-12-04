// Owner: Valky (design), built from the prototype in prototype/App.dc.html. The map home: every spot as a
// pin whose ring fills towards its next civic step, filters, and the list of what neighbours want most.
import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { QUIET_STYLE } from './mapStyle'
import type { Spot } from '../../lib/types'
import { CATEGORY_LABELS } from '../../lib/types'
import { CATEGORY_EMOJI, CATEGORY_PHOTO, isFix, progress } from '../../lib/steps'

const CENTER: [number, number] = [2.1655, 41.3955] // Eixample, Barcelona (lng, lat)
const RING = 2 * Math.PI * 21

function pinElement(spot: Spot, onOpen: (id: string) => void) {
  const p = progress(spot)
  const dash = `${((RING * p.pct) / 100).toFixed(1)} ${RING.toFixed(1)}`
  const el = document.createElement('button')
  el.className = 'pin'
  el.type = 'button'
  el.setAttribute('aria-label', `${spot.title}. ${p.label}`)
  el.innerHTML = `<div class="pin-body">
      <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="21" fill="#fff" stroke="#E6E9ED" stroke-width="4"/>
        <circle cx="26" cy="26" r="21" fill="none" stroke="${p.color}" stroke-width="4" stroke-linecap="round"
          stroke-dasharray="${dash}" transform="rotate(-90 26 26)"/>
      </svg>
      <span class="pin-emoji">${CATEGORY_EMOJI[spot.category]}</span>
      <span class="pin-badge">${spot.report_count}</span>
    </div>`
  el.addEventListener('click', () => onOpen(spot.id))
  return el
}

// Google Maps gestures: drag with one finger, pinch or scroll to zoom, double-tap to zoom in. No rotation, no tilt.
function QuietMap({ spots, onOpen }: { spots: Spot[]; onOpen: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const open = useRef(onOpen)
  useEffect(() => { open.current = onOpen }, [onOpen])

  useEffect(() => {
    if (!box.current) return
    const m = new maplibregl.Map({
      container: box.current,
      style: QUIET_STYLE,
      center: CENTER,
      zoom: 15,
      minZoom: 12,
      maxZoom: 19,
      pitch: 0,
      maxPitch: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
    })
    m.touchZoomRotate.disableRotation()
    m.keyboard.disableRotation()
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m) return
    const markers = spots.map((s) =>
      new maplibregl.Marker({ element: pinElement(s, (id) => open.current(id)) }).setLngLat([s.lng, s.lat]).addTo(m),
    )
    return () => markers.forEach((mk) => mk.remove())
  }, [spots])

  return <div ref={box} className="map" />
}

type Filter = 'all' | 'fix' | 'change'
type Sort = 'popular' | 'recent'

export function MapView({ spots, onOpen, onReport }: { spots: Spot[]; onOpen: (id: string) => void; onReport?: () => void }) {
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
        <QuietMap spots={shown} onOpen={onOpen} />
        {onReport && <button className="report-fab" onClick={onReport}>+ Report something</button>}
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
