import { calcularIntervalos, type Intervalo } from '../domain/consumo'
import {
  consumoMedio,
  consumoPorMes,
  resumoPeriodo,
  type ResumoPeriodo,
} from '../domain/indicadores'
import { limiteEtanol, type LimiteEtanol } from '../domain/etanol'
import { expandirParcelas } from '../domain/parcelas'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { intervaloAnterior, intervaloDoPeriodo, type Periodo } from './periodo'
import { veredito, type Veredito } from './veredito'

export interface LinhaMensal {
  mes: string
  abastecimentos: number
  litros: number
  valorPago: number
  precoMedio: number | null
  kmRodados: number
  kmPorL: number | null
}

export interface CategoriaCusto {
  rotulo: string
  valor: number
}

export interface ComparacaoCusto {
  base: 'total' | 'combustivel'
  veredito: Veredito
}

export interface Analises {
  resumo: ResumoPeriodo
  comparacaoCusto: ComparacaoCusto | null
  /** Média km/L com o mesmo combustível do último mês; é a referência do selo de consumo. */
  mediaConsumoComparada: number | null
  /** Último mês contra os meses do mesmo combustível; null sem dois meses dele. */
  vereditoConsumo: Veredito | null
  vereditoPreco: Veredito | null
  faixaPreco: { min: number; max: number } | null
  etanol: LimiteEtanol | null
  /** km/L do período inteiro (km e litros dos intervalos entre tanques cheios). */
  consumoMedioPeriodo: number | null
  /** Combustível e despesas por categoria no período, do maior para o menor. */
  custoPorCategoria: CategoriaCusto[]
  consumoMensal: { mes: string; kmPorL: number }[]
  precoMensal: { mes: string; preco: number }[]
  tabela: LinhaMensal[]
}

type Familia = 'gasolina' | 'etanol'

/** A família comum a todos os abastecimentos; null se misturam etanol e gasolina. */
function familiaUnica(lista: Abastecimento[]): Familia | null {
  const familias = new Set<Familia>(lista.map((a) => (a.tipo === 'etanol' ? 'etanol' : 'gasolina')))
  return familias.size === 1 ? [...familias][0] : null
}

const mesesDistintos = (datas: string[]) => new Set(datas.map((d) => d.slice(0, 7))).size

/**
 * km/L dos meses com o mesmo combustível do último mês. Etanol rende menos que gasolina:
 * comparar um com a média misturada acusaria o combustível, não o carro.
 */
function consumoComparavel(intervalos: Intervalo[], ordenados: Abastecimento[], ultimoMes: string): number | null {
  const posicao = new Map(ordenados.map((a, i) => [a.id, i]))
  const trecho = (i: Intervalo) => ordenados.slice(posicao.get(i.inicio.id), (posicao.get(i.fim.id) ?? 0) + 1)
  const familia = familiaUnica(intervalos.filter((i) => i.fim.data.startsWith(ultimoMes)).flatMap(trecho))
  if (!familia) return null
  const mesmos = intervalos.filter((i) => familiaUnica(trecho(i)) === familia)
  if (mesesDistintos(mesmos.map((i) => i.fim.data)) < 2) return null
  return consumoMedio(mesmos, mesmos.length)
}

/** Preço médio dos abastecimentos do mesmo combustível do último mês. */
function precoComparavel(doPeriodo: Abastecimento[], ultimoMes: string): number | null {
  const familia = familiaUnica(doPeriodo.filter((a) => a.data.startsWith(ultimoMes)))
  if (!familia) return null
  const mesmos = doPeriodo.filter((a) => familiaUnica([a]) === familia)
  if (mesesDistintos(mesmos.map((a) => a.data)) < 2) return null
  return mesmos.reduce((t, a) => t + a.valorPago, 0) / mesmos.reduce((t, a) => t + a.litros, 0)
}

function compararCusto(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  atual: ResumoPeriodo,
  periodo: Periodo,
  hoje: string,
): ComparacaoCusto | null {
  const intervalo = intervaloAnterior(periodo, hoje)
  // Histórico que começa no meio do período anterior daria uma comparação parcial.
  if (!intervalo || !abastecimentos.some((a) => a.data <= intervalo.inicio)) return null
  const anterior = resumoPeriodo(abastecimentos, despesas, intervalo.inicio, intervalo.fim)
  // Despesas lançadas só a partir do meio do período anterior inflariam o total atual:
  // nesse caso compara só o combustível.
  const lancadasDepois = expandirParcelas(despesas).every((d) => d.data > intervalo.inicio)
  const temDespesas = atual.gastoDespesas > 0 || anterior.gastoDespesas > 0
  const base = lancadasDepois && temDespesas ? 'combustivel' : 'total'
  const campo = base === 'total' ? 'custoTotalUso' : 'custoPorKmCombustivel'
  const [agora, antes] = [atual[campo], anterior[campo]]
  if (agora === null || antes === null) return null
  const v = veredito(agora, antes, 'menor')
  return v && { base, veredito: v }
}

export function montarAnalises(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  periodo: Periodo,
  hoje: string,
): Analises {
  const { inicio, fim: fimDoPeriodo } = intervaloDoPeriodo(periodo, hoje)
  // Parcelas e despesas que ainda vão vencer não entram no custo nem no R$/km de hoje.
  const fim = fimDoPeriodo > hoje ? hoje : fimDoPeriodo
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

  const resumo = resumoPeriodo(abastecimentos, despesas, inicio, fim)
  const categorias = new Map<string, number>()
  if (resumo.gastoCombustivel > 0) categorias.set('Combustível', resumo.gastoCombustivel)
  for (const d of expandirParcelas(despesas)) {
    if (d.data < inicio || d.data > fim) continue
    categorias.set(d.categoria, (categorias.get(d.categoria) ?? 0) + d.valor)
  }
  const custoPorCategoria = [...categorias.entries()]
    .map(([rotulo, valor]) => ({ rotulo, valor }))
    .sort((a, b) => b.valor - a.valor)

  const precoMensal = tabela.flatMap((l) => (l.precoMedio === null ? [] : [{ mes: l.mes, preco: l.precoMedio }]))
  const precos = precoMensal.map((p) => p.preco)
  const consumoDoPeriodo = consumoMedio(intervalos, intervalos.length)

  const ultimoConsumo = consumoMensal.at(-1)
  const mediaConsumoComparada = ultimoConsumo
    ? consumoComparavel(intervalos, ordenados, ultimoConsumo.mes)
    : null
  const ultimoPreco = precoMensal.at(-1)
  const precoDeReferencia = ultimoPreco ? precoComparavel([...meses.values()].flat(), ultimoPreco.mes) : null

  return {
    resumo,
    mediaConsumoComparada,
    vereditoConsumo:
      ultimoConsumo && mediaConsumoComparada !== null
        ? veredito(ultimoConsumo.kmPorL, mediaConsumoComparada, 'maior')
        : null,
    vereditoPreco:
      ultimoPreco && precoDeReferencia !== null ? veredito(ultimoPreco.preco, precoDeReferencia, 'menor') : null,
    faixaPreco: precos.length === 0 ? null : { min: Math.min(...precos), max: Math.max(...precos) },
    etanol: limiteEtanol(abastecimentos.filter((a) => a.data <= hoje)),
    comparacaoCusto: compararCusto(abastecimentos, despesas, resumo, periodo, hoje),
    consumoMedioPeriodo: consumoDoPeriodo,
    custoPorCategoria,
    consumoMensal,
    precoMensal,
    tabela,
  }
}
