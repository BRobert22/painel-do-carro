export interface Vencimento {
  id: number
  descricao: string
  categoria: string
  dataAlvo: string | null
  odometroAlvo: number | null
  recorrente: boolean
  intervaloMeses: number | null
  intervaloKm: number | null
  valorEstimado: number | null
  pago: boolean
}

export type SituacaoVencimento = 'vencido' | 'proximo' | 'ok'

const DIAS_PROXIMO = 30
const KM_PROXIMO = 2000

function partes(data: string): [number, number, number] {
  const [a, m, d] = data.split('-').map(Number)
  return [a, m, d]
}

const diasNoMes = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate()

const pad = (n: number, w: number) => String(n).padStart(w, '0')

/** Soma meses de calendario; o dia e limitado ao ultimo do mes de destino. */
export function somarMeses(data: string, meses: number): string {
  const [ano, mes, dia] = partes(data)
  const total = ano * 12 + (mes - 1) + meses
  const anoDest = Math.floor(total / 12)
  const mesDest = (total % 12) + 1
  const diaDest = Math.min(dia, diasNoMes(anoDest, mesDest))
  return `${pad(anoDest, 4)}-${pad(mesDest, 2)}-${pad(diaDest, 2)}`
}

export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = partes(de)
  const [a2, m2, d2] = partes(ate)
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000)
}

export function situacaoVencimento(
  v: Vencimento,
  hoje: string,
  odometroAtual: number,
): SituacaoVencimento {
  let proximo = false

  if (v.dataAlvo !== null) {
    const dias = diasEntre(hoje, v.dataAlvo)
    if (dias < 0) return 'vencido'
    if (dias <= DIAS_PROXIMO) proximo = true
  }
  if (v.odometroAlvo !== null) {
    const faltam = v.odometroAlvo - odometroAtual
    if (faltam <= 0) return 'vencido'
    if (faltam <= KM_PROXIMO) proximo = true
  }
  return proximo ? 'proximo' : 'ok'
}

export function gerarProximo(
  v: Vencimento,
  paga: { data: string; odometro: number },
): Omit<Vencimento, 'id'> | null {
  if (!v.recorrente) return null

  let dataAlvo: string | null = null
  if (v.intervaloMeses !== null) {
    // sem intervalo de km o vencimento e ancorado no calendario (ex.: IPVA)
    const base = v.intervaloKm === null && v.dataAlvo !== null ? v.dataAlvo : paga.data
    dataAlvo = somarMeses(base, v.intervaloMeses)
  }
  const odometroAlvo = v.intervaloKm !== null ? paga.odometro + v.intervaloKm : null

  const { id: _id, ...resto } = v
  return { ...resto, dataAlvo, odometroAlvo, pago: false }
}
