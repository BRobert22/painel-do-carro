import { somarMeses } from '../domain/vencimentos'

export type Periodo = '12m' | 'ano' | 'tudo'

export const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: '12m', rotulo: '12 meses' },
  { valor: 'ano', rotulo: 'Este ano' },
  { valor: 'tudo', rotulo: 'Tudo' },
]

/** Valor inválido ou ausente cai em 12m. */
export function lerPeriodo(valor: string | string[] | undefined): Periodo {
  return valor === '12m' || valor === 'ano' || valor === 'tudo' ? valor : '12m'
}

/** Intervalo fechado [inicio, fim] em YYYY-MM-DD. */
export function intervaloDoPeriodo(
  periodo: Periodo,
  hoje: string,
): { inicio: string; fim: string } {
  if (periodo === 'ano') {
    const ano = hoje.slice(0, 4)
    return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
  }
  if (periodo === 'tudo') return { inicio: '0001-01-01', fim: '9999-12-31' }
  return { inicio: somarMeses(hoje, -12), fim: hoje }
}

/** Período de comparação com o mesmo tamanho; "tudo" não tem anterior. */
export function intervaloAnterior(periodo: Periodo, hoje: string): { inicio: string; fim: string } | null {
  if (periodo === 'tudo') return null
  const umAnoAtras = somarMeses(hoje, -12)
  if (periodo === 'ano') return { inicio: `${Number(hoje.slice(0, 4)) - 1}-01-01`, fim: umAnoAtras }
  // Véspera do início atual, para o dia da fronteira não contar duas vezes.
  const vespera = new Date(Date.parse(umAnoAtras) - 86_400_000).toISOString().slice(0, 10)
  return { inicio: somarMeses(hoje, -24), fim: vespera }
}
