/** Auxiliares puros de leitura de formulários. */

export function texto(v: FormDataEntryValue | null): string {
  return typeof v === 'string' ? v : ''
}

/** Aceita vírgula decimal; vazio ou inválido vira NaN. */
export function lerNumero(v: FormDataEntryValue | null): number {
  const t = texto(v).trim()
  if (t === '') return NaN
  return Number(t.replace(',', '.'))
}

/** YYYY-MM-DD de um dia que existe no calendário (rejeita 2024-02-31). */
export function dataValida(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const dt = new Date(Date.UTC(a, mes - 1, d))
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === d
}
