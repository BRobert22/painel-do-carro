import { calcularIntervalos } from '../domain/consumo'
import { consumoMedio, resumoPeriodo } from '../domain/indicadores'
import { odometroAtual } from '../domain/odometro'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { somarMeses, type Vencimento } from '../domain/vencimentos'
import { detalharVencimento, type DetalheVencimento } from './vencimento-view'
import { ordenarPorUrgencia } from './vencimento-form'

export interface ComparacaoConsumo {
  /** Diferença entre a média dos últimos 5 tanques cheios e a de 12 meses. */
  diferenca: number
  direcao: 'acima' | 'abaixo' | 'igual'
}

export interface Inicio {
  ultimo: Abastecimento | null
  odometro: number | null
  /** Média dos últimos 5 intervalos entre tanques cheios. */
  consumoMedio: number | null
  media12Meses: number | null
  comparacao: ComparacaoConsumo | null
  /** Quantos tanques cheios faltam para existir o primeiro consumo. */
  faltamTanquesCheios: number
  custoPorKm: number | null
  vencimentos: (Vencimento & DetalheVencimento)[]
}

const MAX_VENCIMENTOS = 3

export function montarInicio(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  vencimentos: Vencimento[],
  hoje: string,
  odometroInicial: number | null = null,
): Inicio {
  const ordenados = [...abastecimentos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )
  const intervalos = calcularIntervalos(abastecimentos)
  const desde = somarMeses(hoje, -12)
  const dos12Meses = intervalos.filter((i) => i.fim.data >= desde)
  const media12Meses = consumoMedio(dos12Meses, dos12Meses.length)
  const media5 = consumoMedio(intervalos, 5)

  let comparacao: ComparacaoConsumo | null = null
  // Com 5 intervalos ou menos, as duas médias são a mesma conta: não há o que comparar.
  if (media5 !== null && media12Meses !== null && dos12Meses.length > 5) {
    const diferenca = Math.round((media5 - media12Meses) * 10) / 10
    comparacao = {
      diferenca: Math.abs(diferenca),
      direcao: diferenca > 0 ? 'acima' : diferenca < 0 ? 'abaixo' : 'igual',
    }
  }

  const odometro = odometroAtual(abastecimentos, despesas, odometroInicial)
  const cheios = ordenados.filter((a) => a.tanqueCheio).length

  const abertos = vencimentos
    .filter((v) => !v.pago)
    .map((v) => ({ ...v, ...detalharVencimento(v, hoje, odometro ?? 0) }))

  return {
    ultimo: ordenados.length > 0 ? ordenados[ordenados.length - 1] : null,
    odometro,
    consumoMedio: media5,
    media12Meses,
    comparacao,
    faltamTanquesCheios: Math.max(0, 2 - cheios),
    custoPorKm: resumoPeriodo(abastecimentos, despesas, desde, hoje).custoPorKmCombustivel,
    vencimentos: ordenarPorUrgencia(abertos).slice(0, MAX_VENCIMENTOS),
  }
}
