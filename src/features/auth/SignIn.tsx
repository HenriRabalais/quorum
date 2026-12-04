// Owner: Henri. Neighbour check with a DNI/NIE, no passwords. For the demo it comes filled in with a test
// identity (12345678Z is the standard example DNI), so one tap on Continue enters the app.
import { useState } from 'react'
import { signIn } from '../../lib/citizen'
import type { Citizen } from '../../lib/types'

const TEST_DNI = '12345678Z'
const TEST_NAME = 'Test neighbour'

export function SignIn({ onDone }: { onDone: (c: Citizen) => void }) {
  const [dni, setDni] = useState(TEST_DNI)
  const [name, setName] = useState(TEST_NAME)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      onDone(await signIn(dni, name))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <p className="tagline">Building a better city, together.</p>
      <h2>Join as a neighbour</h2>
      <p className="muted">We check your DNI or NIE and keep only a scrambled copy of it.</p>
      {dni === TEST_DNI && <p className="muted small">Filled in with a test identity for the demo. Tap Continue.</p>}
      <input placeholder="DNI or NIE" value={dni} onChange={(e) => setDni(e.target.value)} />
      <input placeholder="Name shown to neighbours" value={name} onChange={(e) => setName(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={!dni || !name}>Continue</button>
    </form>
  )
}
