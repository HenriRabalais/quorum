// Owner: Valky (design), built from the prototype in prototype/App.dc.html. The map home: every spot as a
// pin whose ring fills towards its next civic step, filters, and the list of what neighbours want most.
import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { QUIET_STYLE } from './mapStyle'
import type { Spot } from '../../lib/types'
import { CATEGORY_LABELS } from '../../lib/types'
import { CATEGORY_EMOJI, CATEGORY_PHOTO, isFix, progress } from '../../lib/steps'
import { worksUnderWay, type WorkPin } from '../../lib/cityWorks'

const CENTER: [number, number] = [2.1655, 41.3955] // Eixample, Barcelona (lng, lat)
const RING = 2 * Math.PI * 27

// Nick's pin: a 64 px white disc, a 5 px ring filling towards the next step, the emoji, and a count badge.
function pinElement(spot: Spot, onOpen: (id: string) => void) {
  const p = progress(spot)
  const dash = `${((RING * p.pct) / 100).toFixed(1)} ${RING.toFixed(1)}`
  const el = document.createElement('button')
  el.className = 'pin'
  el.type = 'button'
  el.setAttribute('aria-label', `${spot.title}. ${p.label}`)
  el.innerHTML = `<div class="pin-body">
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="#FFFFFF"/>
        <circle cx="32" cy="32" r="27" fill="none" stroke="#ECEFF3" stroke-width="5"/>
        <circle cx="32" cy="32" r="27" fill="none" stroke="${p.color}" stroke-width="5" stroke-linecap="round"
          stroke-dasharray="${dash}" transform="rotate(-90 32 32)"/>
      </svg>
      <span class="pin-emoji">${CATEGORY_EMOJI[spot.category]}</span>
      <span class="pin-badge">${spot.report_count}</span>
    </div>`
  el.addEventListener('click', () => onOpen(spot.id))
  return el
}

// Nick's marker for a city work under way: an orange rounded square with a hard-hat icon.
function workElement(work: WorkPin, onOpen: (w: WorkPin) => void) {
  const el = document.createElement('button')
  el.className = 'work-pin'
  el.type = 'button'
  el.setAttribute('aria-label', `City work under way: ${work.title}`)
  el.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18"/><path d="M5 18v-3a7 7 0 0 1 14 0v3"/><path d="M12 8V5"/></svg>`
  el.addEventListener('click', () => onOpen(work))
  return el
}

const dateEn = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not published')

// Google Maps gestures: drag with one finger, pinch or scroll to zoom, double-tap to zoom in. No rotation, no tilt.
function QuietMap({ spots, onOpen, works, onWork }: { spots: Spot[]; onOpen: (id: string) => void; works: WorkPin[]; onWork: (w: WorkPin) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const open = useRef(onOpen)
  const openWork = useRef(onWork)
  useEffect(() => { open.current = onOpen }, [onOpen])
  useEffect(() => { openWork.current = onWork }, [onWork])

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

  useEffect(() => {
    const m = map.current
    if (!m) return
    const markers = works.map((w) =>
      new maplibregl.Marker({ element: workElement(w, (x) => openWork.current(x)) }).setLngLat([w.lng, w.lat]).addTo(m),
    )
    return () => markers.forEach((mk) => mk.remove())
  }, [works])

  return <div ref={box} className="map" />
}

type Filter = 'all' | 'fix' | 'change'
type Sort = 'popular' | 'recent'

export function MapView({ spots, onOpen, onReport }: { spots: Spot[]; onOpen: (id: string) => void; onReport?: (track: 'fix' | 'change') => void }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('popular')
  const [open, setOpen] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [worksOn, setWorksOn] = useState(false)
  const [works, setWorks] = useState<WorkPin[]>([])
  const [work, setWork] = useState<WorkPin | null>(null)

  useEffect(() => {
    if (worksOn && !works.length) worksUnderWay().then(setWorks).catch(() => setWorks([]))
  }, [worksOn, works.length])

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
    <div className="home">
      <QuietMap spots={shown} onOpen={onOpen} works={worksOn ? works : []} onWork={setWork} />

      <div className="map-overlay">
        <div className="search-pill">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span>Dreta de l'Eixample</span>
        </div>
        <div className="chips">
          {(
            [
              ['all', 'All'],
              ['fix', 'Fix'],
              ['change', 'Change'],
            ] as [Filter, string][]
          ).map(([id, label]) => (
            <button key={id} className={`chip ${filter === id ? 'on' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
          <button className={`chip ${worksOn ? 'on' : ''}`} aria-pressed={worksOn} onClick={() => { setWorksOn(!worksOn); setWork(null) }}>
            In progress
          </button>
        </div>
      </div>

      {onReport && !open && (
        <button className="report-fab press" aria-label="Report something here" onClick={() => setChoosing(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      )}

      <div className={`drawer ${open ? 'open' : ''}`}>
        <button className="drawer-head" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="grabber" aria-hidden="true" />
          <span className="drawer-title">Dreta de l'Eixample</span>
          <span className="drawer-sub">{open ? `${list.length} issues nearby` : 'The change most neighbours want'}</span>
        </button>
        {!open && top && (
          <div className="drawer-top">
            <SpotRow spot={top} onOpen={onOpen} size={80} />
          </div>
        )}
        {open && (
          <>
            <div className="segmented" role="radiogroup" aria-label="Sort issues">
              {(
                [
                  ['popular', 'Most popular'],
                  ['recent', 'Most recent'],
                ] as [Sort, string][]
              ).map(([id, label]) => (
                <button key={id} role="radio" aria-checked={sort === id} className={sort === id ? 'on' : ''} onClick={() => setSort(id)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="drawer-list">
              {list.map((s) => (
                <SpotRow key={s.id} spot={s} onOpen={onOpen} />
              ))}
            </div>
            <div className="drawer-fade" aria-hidden="true" />
          </>
        )}
      </div>

      {work && (
        <div className="choose">
          <button className="scrim" aria-label="Close" onClick={() => setWork(null)} />
          <div role="dialog" aria-label={work.title} className="choose-sheet">
            <span className="grabber" aria-hidden="true" />
            <div className="stack-tight" style={{ gap: 6 }}>
              <span className="muted-13">The city is working on this</span>
              <h2 className="sheet-h">{work.title}</h2>
            </div>
            <div className="settings" style={{ padding: '4px 16px' }}>
              <div className="row between work-row"><span className="muted-15">Started</span><span>{dateEn(work.start)}</span></div>
              <div className="row between work-row"><span className="muted-15">Due to finish</span><span>{dateEn(work.end)}</span></div>
            </div>
            <p className="muted-13">
              From Barcelona City Council's public works open data. No need to report this.
              {work.url && <> <a href={work.url} target="_blank" rel="noreferrer">More from the city</a></>}
            </p>
          </div>
        </div>
      )}

      {choosing && onReport && (
        <div className="choose">
          <button className="scrim" aria-label="Close" onClick={() => setChoosing(false)} />
          <div role="dialog" aria-label="What did you notice?" className="choose-sheet">
            <span className="grabber" aria-hidden="true" />
            <div className="stack-tight">
              <h2 className="sheet-h">What did you notice?</h2>
              <p className="muted-15">Pinned where you're standing.</p>
            </div>
            <div className="choose-list">
              <button className="choose-card press" onClick={() => { setChoosing(false); onReport('fix') }}>
                <span className="choose-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.5-.5-.5-2.5z" /></svg>
                </span>
                <span className="stack-tight grow">
                  <strong>Fix</strong>
                  <span className="muted-13">Something is broken or dirty. It goes to the city's repair service.</span>
                </span>
              </button>
              <button className="choose-card press" onClick={() => { setChoosing(false); onReport('change') }}>
                <span className="choose-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0F1114" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10" /><path d="M12 10c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z" /><path d="M12 13c0-2.8-2-5-5-5 0 2.8 2 5 5 5z" /></svg>
                </span>
                <span className="stack-tight grow">
                  <strong>Change</strong>
                  <span className="muted-13">Something could be better. Neighbours back it first.</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Nick's list row: a square photo, the title, where it is, and a thin bar towards the next step.
export function SpotRow({ spot, onOpen, size = 88 }: { spot: Spot; onOpen: (id: string) => void; size?: number }) {
  const p = progress(spot)
  return (
    <button className="spot-row press" onClick={() => onOpen(spot.id)}>
      <span className="spot-photo" style={{ width: size, height: size, backgroundImage: `url(${CATEGORY_PHOTO[spot.category]})` }} aria-hidden="true" />
      <span className="spot-text">
        <span className="row-title">{spot.title}</span>
        <span className="muted-13">{CATEGORY_LABELS[spot.category]} · {isFix(spot.category) ? 'Fix' : 'Change'}</span>
        <span className="bar"><span style={{ width: `${p.pct}%`, background: p.color }} /></span>
        <span className="muted-13">{p.label}</span>
      </span>
    </button>
  )
}
