import { calcularIntervalos } from '../domain/consumo'
import {
  consumoMedio,
  consumoPorMes,
  consumoPorTipo,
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

export interface TipoConsumo {
  chave: 'gasolina_comum' | 'gasolina_aditivada' | 'etanol' | 'misto'
  rotulo: string
  kmPorL: number | null
}

export interface CombustivelAnalise {
  chave: 'gasolina_comum' | 'gasolina_aditivada' | 'etanol'
  rotulo: string
  kmPorL: number | null
  /** Custo por km nos intervalos puros deste combustível. */
  custoPorKm: number | null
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
  /** Último mês contra a média do período; null com menos de dois meses. */
  vereditoConsumo: Veredito | null
  vereditoPreco: Veredito | null
  faixaPreco: { min: number; max: number } | null
  etanol: LimiteEtanol | null
  /** km/L do período inteiro (km e litros dos intervalos entre tanques cheios). */
  consumoMedioPeriodo: number | null
  porCombustivel: CombustivelAnalise[]
  /** Combustível e despesas por categoria no período, do maior para o menor. */
  custoPorCategoria: CategoriaCusto[]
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
  // Sem despesas lançadas antes, o total pareceria ter disparado: compara só o combustível.
  const base = anterior.gastoDespesas === 0 && atual.gastoDespesas > 0 ? 'combustivel' : 'total'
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

  const tipos = consumoPorTipo(intervalos)
  const porTipo = (Object.keys(ROTULOS) as TipoConsumo['chave'][]).map((chave) => ({
    chave,
    rotulo: ROTULOS[chave],
    kmPorL: tipos[chave].kmPorL,
  }))

  const posicao = new Map(ordenados.map((a, i) => [a.id, i]))
  const custoKm = { gasolina_comum: [0, 0], gasolina_aditivada: [0, 0], etanol: [0, 0] }
  for (const i of intervalos) {
    if (i.classificacao !== 'puro' || i.tipo === null) continue
    const de = (posicao.get(i.inicio.id) ?? 0) + 1
    const ate = posicao.get(i.fim.id) ?? 0
    const custo = ordenados.slice(de, ate + 1).reduce((t, a) => t + a.valorPago, 0)
    custoKm[i.tipo][0] += custo
    custoKm[i.tipo][1] += i.km
  }
  const porCombustivel = (['gasolina_comum', 'gasolina_aditivada', 'etanol'] as const).map(
    (chave) => ({
      chave,
      rotulo: ROTULOS[chave],
      kmPorL: tipos[chave].kmPorL,
      custoPorKm: custoKm[chave][1] > 0 ? custoKm[chave][0] / custoKm[chave][1] : null,
    }),
  )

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

  return {
    resumo,
    vereditoConsumo:
      consumoMensal.length < 2 || consumoDoPeriodo === null
        ? null
        : veredito(consumoMensal[consumoMensal.length - 1].kmPorL, consumoDoPeriodo, 'maior'),
    vereditoPreco:
      precos.length < 2 || resumo.precoMedioPorLitro === null
        ? null
        : veredito(precos[precos.length - 1], resumo.precoMedioPorLitro, 'menor'),
    faixaPreco: precos.length === 0 ? null : { min: Math.min(...precos), max: Math.max(...precos) },
    etanol: limiteEtanol(abastecimentos.filter((a) => a.data <= hoje)),
    comparacaoCusto: compararCusto(abastecimentos, despesas, resumo, periodo, hoje),
    consumoMedioPeriodo: consumoDoPeriodo,
    porCombustivel,
    custoPorCategoria,
    consumoMensal,
    precoMensal,
    porTipo,
    tabela,
  }
}
