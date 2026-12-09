import { calcularIntervalos } from '../domain/consumo'
import {
  consumoPorMes,
  consumoPorTipo,
  resumoPeriodo,
  type ResumoPeriodo,
} from '../domain/indicadores'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { intervaloDoPeriodo, type Periodo } from './periodo'

export interface LinhaMensal {
  mes: string
  abastecimentos: number
  litros: number
  valorPago: number
  precoMedio: number | null
  kmRodados: number
  kmPorL: number | null
}

export interface TipoConsumo {
  chave: 'gasolina_comum' | 'gasolina_aditivada' | 'etanol' | 'misto'
  rotulo: string
  kmPorL: number | null
}

export interface Analises {
  resumo: ResumoPeriodo
  consumoMensal: { mes: string; kmPorL: number }[]
  precoMensal: { mes: string; preco: number }[]
  porTipo: TipoConsumo[]
  tabela: LinhaMensal[]
}

const ROTULOS: Record<TipoConsumo['chave'], string> = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
  misto: 'Misto',
}

export function montarAnalises(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  periodo: Periodo,
  hoje: string,
): Analises {
  const { inicio, fim } = intervaloDoPeriodo(periodo, hoje)
  const ordenados = [...abastecimentos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )
  const intervalos = calcularIntervalos(abastecimentos).filter(
    (i) => i.fim.data >= inicio && i.fim.data <= fim,
  )
  const consumoMensal = consumoPorMes(intervalos)
  const kmPorLDoMes = new Map(consumoMensal.map((c) => [c.mes, c.kmPorL]))

  const meses = new Map<string, Abastecimento[]>()
  for (const a of ordenados) {
    if (a.data < inicio || a.data > fim) continue
    const mes = a.data.slice(0, 7)
    meses.set(mes, [...(meses.get(mes) ?? []), a])
  }

  const tabela: LinhaMensal[] = [...meses.entries()].map(([mes, lista]) => {
    const litros = lista.reduce((t, a) => t + a.litros, 0)
    const valorPago = lista.reduce((t, a) => t + a.valorPago, 0)
    // No primeiro mês parcial, litros e valor só contam a partir de `inicio`; o km usa o mesmo corte.
    const corte = `${mes}-01` > inicio ? `${mes}-01` : inicio
    const anterior = [...ordenados].reverse().find((a) => a.data < corte)
    const base = anterior ?? lista[0]
    return {
      mes,
      abastecimentos: lista.length,
      litros,
      valorPago,
      precoMedio: litros > 0 ? valorPago / litros : null,
      kmRodados: lista[lista.length - 1].odometro - base.odometro,
      kmPorL: kmPorLDoMes.get(mes) ?? null,
    }
  })

  const tipos = consumoPorTipo(intervalos)
  const porTipo = (Object.keys(ROTULOS) as TipoConsumo['chave'][]).map((chave) => ({
    chave,
    rotulo: ROTULOS[chave],
    kmPorL: tipos[chave].kmPorL,
  }))

  return {
    resumo: resumoPeriodo(abastecimentos, despesas, inicio, fim),
    consumoMensal,
    precoMensal: tabela.flatMap((l) => (l.precoMedio === null ? [] : [{ mes: l.mes, preco: l.precoMedio }])),
    porTipo,
    tabela,
  }
}
