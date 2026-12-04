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
import { WalkUp } from './features/report/WalkUp'
import { launchStory } from './features/report/demo'

type Tab = 'map' | 'follow' | 'you'

const TAB_ICON: Record<Tab, React.ReactNode> = {
  map: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6.5 9 4v14l-6 2.5zM10 4l5 2v14l-5-2zM16 6l5-2v14l-5 2z" /></svg>,
  follow: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>,
  you: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
}

export default function App() {
  const [citizen, setCitizen] = useState<Citizen | null>(currentCitizen())
  const [spots, setSpots] = useState<Spot[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [showAbout, setShowAbout] = useState(false)
  const [reporting, setReporting] = useState<'fix' | 'change' | null>(null)
  const [tab, setTab] = useState<Tab>('map')
  const [walkUp, setWalkUp] = useState(true) // the demo opens on the walk-up, once per load

  useEffect(() => {
    const load = () => listSpots().then(setSpots)
    load()
    return onChanges(load)
  }, [])

  // Sign-in and About keep the plain page with the Quorum header; the app itself is full-screen, as in Nick's prototype.
  if (showAbout || !citizen)
    return (
      <main className="app">
        <header className="row between">
          <h1>Quorum</h1>
          <button className="link muted" onClick={() => setShowAbout(!showAbout)}>{showAbout ? 'Close' : 'About'}</button>
        </header>
        {showAbout ? <About onBack={() => setShowAbout(false)} /> : <SignIn onDone={setCitizen} />}
      </main>
    )

  if (walkUp) return <WalkUp story={launchStory()} onOpen={() => setWalkUp(false)} />

  return (
    <main className="app bare opening">
      {reporting ? (
        <NewReport
          track={reporting}
          authorId={citizen.id}
          onBack={() => setReporting(null)}
          onOpen={(id) => {
            setReporting(null)
            setOpenId(id)
          }}
        />
      ) : openId ? (
        <SpotDetail id={openId} authorId={citizen.id} onBack={() => setOpenId(null)} />
      ) : tab === 'follow' ? (
        <Following citizen={citizen} onOpen={setOpenId} />
      ) : tab === 'you' ? (
        <You citizen={citizen} onOpen={setOpenId} onAbout={() => setShowAbout(true)} />
      ) : (
        <MapView spots={spots} onOpen={setOpenId} onReport={setReporting} />
      )}
      {!openId && !reporting && (
        <>
          {tab !== 'map' && <div className="tabfade" aria-hidden="true" />}
          <nav className="tabbar" aria-label="Sections">
            {([['map', 'Map'], ['follow', 'Following'], ['you', 'You']] as const).map(([id, label]) => (
              <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {TAB_ICON[id]}
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </>
      )}
    </main>
  )
}
