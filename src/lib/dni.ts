// Spanish DNI / NIE check. A real launch would verify identity through Cl@ve; this prototype
// checks the number is well formed and its control letter is right, then keeps only a hash.

const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE'

export function isValidDniOrNie(input: string): boolean {
  const id = input.toUpperCase().replace(/[\s-]/g, '')
  let digits: string
  if (/^\d{8}[A-Z]$/.test(id)) {
    digits = id.slice(0, 8)
  } else if (/^[XYZ]\d{7}[A-Z]$/.test(id)) {
    digits = String('XYZ'.indexOf(id[0])) + id.slice(1, 8)
  } else {
    return false
  }
  return LETTERS[Number(digits) % 23] === id[8]
}

export async function hashId(input: string): Promise<string> {
  const id = input.toUpperCase().replace(/[\s-]/g, '')
  const bytes = new TextEncoder().encode(`groundswell:${id}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
