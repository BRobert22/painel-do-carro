import type { Despesa } from './tipos'
import { somarMeses } from './vencimentos'

export interface Parcela {
  numero: number
  total: number
  data: string
  valor: number
}

/**
 * Divide o total em `parcelas` mensais a partir de `data`. Em centavos inteiros; a sobra
 * fica na primeira parcela. As datas partem sempre da primeira (o dia 31 volta ao 31).
 */
export function calcularParcelas(d: { data: string; valor: number; parcelas: number }): Parcela[] {
  const totalCentavos = Math.round(d.valor * 100)
  const base = Math.floor(totalCentavos / d.parcelas)
  const sobra = totalCentavos - base * d.parcelas
  return Array.from({ length: d.parcelas }, (_, i) => ({
    numero: i + 1,
    total: d.parcelas,
    data: somarMeses(d.data, i),
    valor: (i === 0 ? base + sobra : base) / 100,
  }))
}

/** Cada parcela vira uma despesa (mesmo id, `parcelas: 1`) para somar no mês do vencimento. */
export function expandirParcelas(despesas: Despesa[]): Despesa[] {
  return despesas.flatMap((d) =>
    d.parcelas <= 1
      ? [d]
      : calcularParcelas(d).map((p) => ({ ...d, data: p.data, valor: p.valor, parcelas: 1 })),
  )
}
