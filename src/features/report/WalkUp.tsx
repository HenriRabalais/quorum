// Seeing the issue, before the app: Nick's walk-up video and the neighbour's own thought, in quotes.
// It's real life, not app UI, so there's no app button; a tap anywhere opens Quorum.
import { DEMO, type Story } from './demo'

export function WalkUp({ story, onOpen }: { story: Story; onOpen: () => void }) {
  const d = DEMO[story]
  return (
    <button className="walkup" onClick={onOpen} aria-label={`${d.thought} Tap to open Quorum`}>
      <video src={d.see} poster={d.still} autoPlay muted playsInline loop />
      <span className="walkup-fade" aria-hidden="true" />
      <span className="walkup-body">
        <q>{d.thought}</q>
        <span className="walkup-hint"><span aria-hidden="true" className="walkup-dot" />Tap to open Quorum</span>
      </span>
    </button>
  )
}
