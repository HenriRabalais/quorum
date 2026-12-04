import { useEffect, useState } from 'react'
import { listSpots, onChanges } from './lib/api'
import { currentCitizen } from './lib/citizen'
import type { Citizen, Spot } from './lib/types'
import { SignIn } from './features/auth/SignIn'
import { MapView } from './features/map/MapView'
import { SpotDetail } from './features/spot/SpotDetail'

export default function App() {
  const [citizen, setCitizen] = useState<Citizen | null>(currentCitizen())
  const [spots, setSpots] = useState<Spot[]>([])
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    const load = () => listSpots().then(setSpots)
    load()
    return onChanges(load)
  }, [])

  return (
    <main className="app">
      <header className="row between">
        <h1>Groundswell</h1>
        {citizen && <span className="muted">{citizen.display_name}</span>}
      </header>
      {!citizen ? (
        <SignIn onDone={setCitizen} />
      ) : openId ? (
        <SpotDetail id={openId} authorId={citizen.id} onBack={() => setOpenId(null)} />
      ) : (
        <MapView spots={spots} onOpen={setOpenId} />
      )}
    </main>
  )
}
