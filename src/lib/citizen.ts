// The signed-in neighbour, kept in this browser. No passwords: the DNI/NIE is checked and hashed.
import { supabase } from './supabase'
import { hashId, isValidDniOrNie } from './dni'
import type { Citizen } from './types'

const KEY = 'groundswell.citizen'

export function currentCitizen(): Citizen | null {
  const raw = localStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as Citizen) : null
}

export async function signIn(dniOrNie: string, displayName: string): Promise<Citizen> {
  if (!isValidDniOrNie(dniOrNie)) throw new Error('That DNI or NIE does not look valid.')
  const dni_hash = await hashId(dniOrNie)
  const { data, error } = await supabase
    .from('citizens')
    .upsert({ dni_hash, display_name: displayName }, { onConflict: 'dni_hash' })
    .select('id, display_name')
    .single()
  if (error) throw error
  localStorage.setItem(KEY, JSON.stringify(data))
  return data as Citizen
}

export function signOut() {
  localStorage.removeItem(KEY)
}
