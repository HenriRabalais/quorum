// Owner: Henri, from Nick's prototype (Following and You tabs): what a neighbour follows and has reported.
import { useEffect, useState } from 'react'
import { mySpots, onChanges } from '../../lib/api'
import type { Citizen, Spot } from '../../lib/types'
import { CATEGORY_PHOTO, progress } from '../../lib/steps'
import { signOut } from '../../lib/citizen'

function useMySpots(authorId: string) {
  const [spots, setSpots] = useState<Spot[] | null>(null)
  useEffect(() => {
    const load = () => mySpots(authorId).then(setSpots).catch(() => setSpots([]))
    load()
    return onChanges(load)
  }, [authorId])
  return spots
}

function Row({ spot, onOpen }: { spot: Spot; onOpen: (id: string) => void }) {
  const p = progress(spot)
  return (
    <button className="spot-card" onClick={() => onOpen(spot.id)}>
      <img src={CATEGORY_PHOTO[spot.category]} alt="" />
      <span className="stack-tight">
        <strong>{spot.title}</strong>
        <span className="bar"><span style={{ width: `${p.pct}%`, background: p.color }} /></span>
        <span className="muted small">{p.label}</span>
      </span>
    </button>
  )
}

export function Following({ citizen, onOpen }: { citizen: Citizen; onOpen: (id: string) => void }) {
  const spots = useMySpots(citizen.id)
  return (
    <div className="stack tab-page">
      <h2 className="issue-title">Following</h2>
      <p className="muted">How the things you reported or backed are moving.</p>
      {spots?.length === 0 && <p className="muted">Nothing yet. Back a spot on the map, or report something.</p>}
      {spots?.map((s) => <Row key={s.id} spot={s} onOpen={onOpen} />)}
    </div>
  )
}

export function You({ citizen, onOpen }: { citizen: Citizen; onOpen: (id: string) => void }) {
  const spots = useMySpots(citizen.id)
  return (
    <div className="stack tab-page">
      <h2 className="issue-title">{citizen.display_name}</h2>
      <p className="muted">Dreta de l'Eixample neighbour</p>
      <h3 className="section-label">Your reports</h3>
      {spots?.length === 0 && <p className="muted">None yet.</p>}
      {spots?.map((s) => <Row key={s.id} spot={s} onOpen={onOpen} />)}
      <button className="link muted small" onClick={() => { signOut(); location.reload() }}>Sign out</button>
    </div>
  )
}
