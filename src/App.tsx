import { useEffect, useState } from 'react'
import { listSpots, onChanges } from './lib/api'
import { currentCitizen } from './lib/citizen'
import type { Citizen, Spot } from './lib/types'
import { SignIn } from './features/auth/SignIn'
import { MapView } from './features/map/MapView'
import { SpotDetail } from './features/spot/SpotDetail'
import { About } from './features/about/About'
import { NewReport } from './features/report/NewReport'
import { Following, You } from './features/you/Following'

export default function App() {
  const [citizen, setCitizen] = useState<Citizen | null>(currentCitizen())
  const [spots, setSpots] = useState<Spot[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [showAbout, setShowAbout] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [tab, setTab] = useState<'map' | 'follow' | 'you'>('map')

  useEffect(() => {
    const load = () => listSpots().then(setSpots)
    load()
    return onChanges(load)
  }, [])

  return (
    <main className="app">
      <header className="row between">
        <h1>Quorum</h1>
        <span className="row">
          <button className="link muted" onClick={() => setShowAbout(true)}>About</button>
          {citizen && <span className="muted">{citizen.display_name}</span>}
        </span>
      </header>
      {showAbout ? (
        <About onBack={() => setShowAbout(false)} />
      ) : !citizen ? (
        <SignIn onDone={setCitizen} />
      ) : reporting ? (
        <NewReport
          authorId={citizen.id}
          onBack={() => setReporting(false)}
          onDone={(id) => {
            setReporting(false)
            setOpenId(id)
          }}
        />
      ) : openId ? (
        <SpotDetail id={openId} authorId={citizen.id} onBack={() => setOpenId(null)} />
      ) : tab === 'follow' ? (
        <Following citizen={citizen} onOpen={setOpenId} />
      ) : tab === 'you' ? (
        <You citizen={citizen} onOpen={setOpenId} />
      ) : (
        <MapView spots={spots} onOpen={setOpenId} onReport={() => setReporting(true)} />
      )}
      {citizen && !showAbout && !openId && !reporting && (
        <nav className="tabbar" aria-label="Sections">
          {([['map', 'Map'], ['follow', 'Following'], ['you', 'You']] as const).map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      )}
    </main>
  )
}
