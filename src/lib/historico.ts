import { calcularIntervalos } from '../domain/consumo'
import { calcularParcelas } from '../domain/parcelas'
import type { Abastecimento, Despesa, TipoCombustivel } from '../domain/tipos'

export type FiltroHistorico = 'tudo' | 'abastecimentos' | 'despesas'

export const FILTROS: { valor: FiltroHistorico; rotulo: string }[] = [
  { valor: 'tudo', rotulo: 'Tudo' },
  { valor: 'abastecimentos', rotulo: 'Abastecimentos' },
  { valor: 'despesas', rotulo: 'Despesas' },
]

export function lerFiltro(valor: string | string[] | undefined): FiltroHistorico {
  return valor === 'abastecimentos' || valor === 'despesas' ? valor : 'tudo'
}

export const ROTULO_COMBUSTIVEL: Record<TipoCombustivel, string> = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
}

export type RegistroHistorico =
  | {
      tipo: 'abastecimento'
      id: number
      data: string
      odometro: number
      titulo: string
      litros: number
      precoLitro: number
      total: number
      /** km/L do tanque que este abastecimento fechou; null em parcial ou no primeiro tanque cheio. */
      kmPorL: number | null
      parcial: boolean
    }
  | {
      tipo: 'despesa'
      id: number
      data: string
      odometro: number | null
      titulo: string
      categoria: string
      total: number
      parcelas: number
    }

export interface MesHistorico {
  /** 'YYYY-MM' */
  mes: string
  total: number
  registros: RegistroHistorico[]
}

/** Registros do mais recente ao mais antigo, agrupados por mês com o total de cada um. */
export function montarHistorico(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  filtro: FiltroHistorico = 'tudo',
): MesHistorico[] {
  const kmPorL = new Map(calcularIntervalos(abastecimentos).map((i) => [i.fim.id, i.kmPorL]))
  const registros: RegistroHistorico[] = []

  if (filtro !== 'despesas') {
    for (const a of abastecimentos) {
      registros.push({
        tipo: 'abastecimento',
        id: a.id,
        data: a.data,
        odometro: a.odometro,
        titulo: ROTULO_COMBUSTIVEL[a.tipo],
        litros: a.litros,
        precoLitro: a.litros > 0 ? a.valorPago / a.litros : 0,
        total: a.valorPago,
        kmPorL: a.tanqueCheio ? (kmPorL.get(a.id) ?? null) : null,
        parcial: !a.tanqueCheio,
      })
    }
  }
  if (filtro !== 'abastecimentos') {
    for (const d of despesas) {
      registros.push({
        tipo: 'despesa',
        id: d.id,
        data: d.data,
        odometro: d.odometro,
        titulo: d.descricao,
        categoria: d.categoria,
        total: d.valor,
        parcelas: d.parcelas,
      })
    }
  }

  registros.sort(
    (a, b) =>
      b.data.localeCompare(a.data) ||
      (b.odometro ?? 0) - (a.odometro ?? 0) ||
      b.id - a.id,
  )

  const meses = new Map<string, MesHistorico>()
  for (const r of registros) {
    const mes = r.data.slice(0, 7)
    const m = meses.get(mes) ?? { mes, total: 0, registros: [] }
    // Despesa parcelada: o mês da primeira parcela conta só a primeira parcela, não o total.
    m.total += r.tipo === 'despesa' && r.parcelas > 1 ? calcularParcelas({ data: r.data, valor: r.total, parcelas: r.parcelas })[0].valor : r.total
    m.registros.push(r)
    meses.set(mes, m)
  }
  return [...meses.values()]
}
