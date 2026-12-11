import { calcularIntervalos } from '../domain/consumo'
import { consumoMedio } from '../domain/indicadores'
import type { Abastecimento } from '../domain/tipos'
import { somarMeses, type SituacaoVencimento, type Vencimento } from '../domain/vencimentos'
import { ordenarPorUrgencia } from './vencimento-form'
import { detalharVencimento } from './vencimento-view'

export interface ResultadoAbastecimento {
  id: number
  /** Consumo do tanque que este abastecimento fechou; null em parcial ou sem tanque cheio anterior. */
  kmPorL: number | null
  parcial: boolean
  media12Meses: number | null
  /** O vencimento por km mais urgente depois deste odômetro. */
  vencimento: { descricao: string; falta: string; situacao: SituacaoVencimento } | null
}

export function montarResultado(
  todos: Abastecimento[],
  criado: Abastecimento,
  vencimentos: Vencimento[],
  hoje: string,
): ResultadoAbastecimento {
  const intervalos = calcularIntervalos(todos)
  const fechado = intervalos.find((i) => i.fim.id === criado.id)
  const desde = somarMeses(hoje, -12)
  const recentes = intervalos.filter((i) => i.fim.data >= desde)

  const porKm = vencimentos
    .filter((v) => !v.pago && v.odometroAlvo !== null)
    .map((v) => ({ ...v, ...detalharVencimento(v, hoje, criado.odometro) }))
  const [primeiro] = ordenarPorUrgencia(porKm)

  return {
    id: criado.id,
    kmPorL: criado.tanqueCheio ? (fechado?.kmPorL ?? null) : null,
    parcial: !criado.tanqueCheio,
    // Com um só intervalo, a média de 12 meses seria o próprio consumo.
    media12Meses: recentes.length >= 2 ? consumoMedio(recentes, recentes.length) : null,
    vencimento: primeiro
      ? { descricao: primeiro.descricao, falta: primeiro.falta, situacao: primeiro.situacao }
      : null,
  }
}

/** Referência para o consumo previsto: o último tanque cheio e os litros colocados desde ele. */
export function baseDoTanque(
  todos: Abastecimento[],
): { odometro: number; litrosDesde: number } | null {
  const ordenados = [...todos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )
  let i = ordenados.length - 1
  while (i >= 0 && !ordenados[i].tanqueCheio) i--
  if (i < 0) return null
  const litrosDesde = ordenados.slice(i + 1).reduce((t, a) => t + a.litros, 0)
  return { odometro: ordenados[i].odometro, litrosDesde }
}
