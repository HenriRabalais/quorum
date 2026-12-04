// Owner: Henri. What the city is already doing near a spot: its public works, what they cost and who ran them.
import { useEffect, useState } from 'react'
import { cityWorks, type CityWork } from '../../lib/cityWorks'

const euros = (n: number) =>
  n >= 1e6 ? `€${(n / 1e6).toLocaleString('en', { maximumFractionDigits: 1 })} million` : `€${Math.round(n).toLocaleString('en')}`
const monthYear = (d: string | null) => (d ? new Date(d).toLocaleDateString('en', { month: 'short', year: 'numeric' }) : '')

export function CityWorksView({ lat, lng }: { lat: number; lng: number }) {
  const [works, setWorks] = useState<CityWork[] | null>(null)
  const [all, setAll] = useState(false)

  useEffect(() => {
    cityWorks(lat, lng).then(setWorks).catch(() => setWorks([]))
  }, [lat, lng])

  if (!works || works.length === 0) return null

  const total = works.reduce((s, w) => s + (w.cost ?? 0), 0)
  const shown = all ? works : works.slice(0, 3)

  return (
    <section className="panel works" aria-label="What the city is doing here">
      <div className="stack-tight">
        <strong>What the city is doing here</strong>
        <span className="muted small">
          {works.length} public work{works.length === 1 ? '' : 's'} within 150 m since 2021
          {total > 0 ? `, ${euros(total)} where the cost is published` : ''}. Source: Open Data BCN.
        </span>
      </div>
      {shown.map((w) => (
        <div key={w.title} className="work">
          <span className="work-title">{w.url ? <a href={w.url} target="_blank" rel="noreferrer">{w.title}</a> : w.title}</span>
          <span className="muted small">
            <strong className="work-cost">{w.cost ? euros(w.cost) : 'Cost not published'}</strong> ·{' '}
            {w.status === 'under way' ? `under way, due ${monthYear(w.end)}` : `finished ${monthYear(w.end)}`} · {w.promoter}
          </span>
        </div>
      ))}
      {works.length > 3 && (
        <button className="link accent" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `See all ${works.length}`}
        </button>
      )}
    </section>
  )
}
