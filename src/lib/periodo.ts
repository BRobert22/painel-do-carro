import { somarMeses } from '../domain/vencimentos'

export type Periodo = '12m' | 'ano' | 'tudo'

export const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: '12m', rotulo: 'Últimos 12 meses' },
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
