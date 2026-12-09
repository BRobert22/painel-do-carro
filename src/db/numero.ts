export function paraNumero(v: string): number
export function paraNumero(v: string | null): number | null
export function paraNumero(v: string | null): number | null {
  return v === null ? null : Number(v)
}
