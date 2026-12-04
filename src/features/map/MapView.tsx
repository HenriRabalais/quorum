// Owner: Valky. Map of spots with progress toward the threshold, plus the "close to you" list.
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { Spot } from '../../lib/types'
import { CATEGORY_LABELS } from '../../lib/types'

const CENTER: [number, number] = [41.3955, 2.1655] // Eixample, Barcelona

export function MapView({ spots, onOpen }: { spots: Spot[]; onOpen: (id: string) => void }) {
  return (
    <div className="stack">
      <MapContainer center={CENTER} zoom={15} className="map">
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {spots.map((s) => (
          <CircleMarker
            key={s.id}
            center={[s.lat, s.lng]}
            radius={10 + Math.min(s.report_count, 25) / 2}
            pathOptions={{ color: s.report_count >= s.threshold - 1 ? '#c6f432' : '#111', fillOpacity: 0.8 }}
            eventHandlers={{ click: () => onOpen(s.id) }}
          >
            <Tooltip>
              {s.title} · {s.report_count}/{s.threshold}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      <h3>Close to you</h3>
      {spots.map((s) => (
        <button key={s.id} className="card row" onClick={() => onOpen(s.id)}>
          <span className="ring">{s.report_count}</span>
          <span className="stack-tight">
            <strong>{s.title}</strong>
            <span className="muted">
              {CATEGORY_LABELS[s.category]} · {s.report_count} of {s.threshold} voices · {s.status}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
