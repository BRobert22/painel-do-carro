import { calcularIntervalos } from '../domain/consumo'
import { consumoMedio, resumoPeriodo } from '../domain/indicadores'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { situacaoVencimento, type SituacaoVencimento, type Vencimento } from '../domain/vencimentos'
import { ordenarPorUrgencia } from './vencimento-form'

export interface Inicio {
  ultimo: Abastecimento | null
  consumoMedio: number | null
  gastoCombustivelMes: number
  gastoDespesasMes: number
  vencimentos: (Vencimento & { situacao: SituacaoVencimento })[]
}

export function montarInicio(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  vencimentos: Vencimento[],
  hoje: string,
): Inicio {
  const ordenados = [...abastecimentos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )
  const odometroAtual = ordenados.reduce((m, a) => Math.max(m, a.odometro), 0)
  const mes = hoje.slice(0, 7)
  const resumoMes = resumoPeriodo(abastecimentos, despesas, `${mes}-01`, `${mes}-31`)

  return {
    ultimo: ordenados.length > 0 ? ordenados[ordenados.length - 1] : null,
    consumoMedio: consumoMedio(calcularIntervalos(abastecimentos), 5),
    gastoCombustivelMes: resumoMes.gastoCombustivel,
    gastoDespesasMes: resumoMes.gastoDespesas,
    vencimentos: ordenarPorUrgencia(
      vencimentos
        .filter((v) => !v.pago)
        .map((v) => ({ ...v, situacao: situacaoVencimento(v, hoje, odometroAtual) })),
    ).slice(0, 5),
  }
}
