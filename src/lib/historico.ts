import { normalizarNome } from '../domain/catalogo-pecas'
import { calcularIntervalos } from '../domain/consumo'
import type { Abastecimento, Despesa, TipoCombustivel } from '../domain/tipos'

export type FiltroHistorico = 'tudo' | 'abastecimentos' | 'despesas' | 'manutencao'

export const FILTROS: { valor: FiltroHistorico; rotulo: string }[] = [
  { valor: 'tudo', rotulo: 'Tudo' },
  { valor: 'abastecimentos', rotulo: 'Abastecimentos' },
  { valor: 'despesas', rotulo: 'Despesas' },
  { valor: 'manutencao', rotulo: 'Manutenção' },
]

export function lerFiltro(valor: string | string[] | undefined): FiltroHistorico {
  return valor === 'abastecimentos' || valor === 'despesas' || valor === 'manutencao' ? valor : 'tudo'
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
      /** Categoria Manutenção ou despesa gerada por uma troca de peça. */
      manutencao: boolean
      /** Peça trocada, quando a despesa nasceu de uma troca. */
      peca: string | null
    }
  | {
      /** Troca de peça sem valor (não gerou despesa). */
      tipo: 'troca'
      id: number
      data: string
      odometro: number
      titulo: string
      total: 0
    }

/** O que o histórico precisa de uma troca de peça. */
export interface TrocaHistorico {
  id: number
  data: string
  odometro: number
  peca: string
  despesaId: number | null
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
  trocas: TrocaHistorico[] = [],
): MesHistorico[] {
  const pecaDaDespesa = new Map(trocas.filter((t) => t.despesaId !== null).map((t) => [t.despesaId as number, t.peca]))
  const kmPorL = new Map(calcularIntervalos(abastecimentos).map((i) => [i.fim.id, i.kmPorL]))
  const registros: RegistroHistorico[] = []

  if (filtro === 'tudo' || filtro === 'abastecimentos') {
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
      const peca = pecaDaDespesa.get(d.id) ?? null
      const manutencao = peca !== null || normalizarNome(d.categoria) === 'manutencao'
      if (filtro === 'manutencao' && !manutencao) continue
      registros.push({
        tipo: 'despesa',
        id: d.id,
        data: d.data,
        odometro: d.odometro,
        titulo: d.descricao,
        categoria: d.categoria,
        total: d.valor,
        parcelas: d.parcelas,
        manutencao,
        peca,
      })
    }
  }
  if (filtro === 'tudo' || filtro === 'manutencao') {
    for (const t of trocas) {
      if (t.despesaId !== null) continue
      registros.push({ tipo: 'troca', id: t.id, data: t.data, odometro: t.odometro, titulo: `Troca: ${t.peca}`, total: 0 })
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
    m.total += r.total
    m.registros.push(r)
    meses.set(mes, m)
  }
  return [...meses.values()]
}
