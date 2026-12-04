// Owner: Henri. Neighbour check with a DNI/NIE, no passwords.
import { useState } from 'react'
import { signIn } from '../../lib/citizen'
import type { Citizen } from '../../lib/types'

export function SignIn({ onDone }: { onDone: (c: Citizen) => void }) {
  const [dni, setDni] = useState('')
  const [name, setName] = useState('')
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
      <h2>Join as a neighbour</h2>
      <p className="muted">We check your DNI or NIE and keep only a scrambled copy of it.</p>
      <input placeholder="DNI or NIE" value={dni} onChange={(e) => setDni(e.target.value)} />
      <input placeholder="Name shown to neighbours" value={name} onChange={(e) => setName(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={!dni || !name}>Continue</button>
    </form>
  )
}
