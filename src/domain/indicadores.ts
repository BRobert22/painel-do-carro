import type { Abastecimento, Despesa, TipoCombustivel } from './tipos'
import type { Intervalo } from './consumo'
import { expandirParcelas } from './parcelas'

export interface ResumoPeriodo {
  kmRodados: number
  litros: number
  gastoCombustivel: number
  gastoDespesas: number
  precoMedioPorLitro: number | null
  custoPorKmCombustivel: number | null
  custoTotalUso: number | null
}

const porDataEOdometro = (a: Abastecimento, b: Abastecimento) =>
  a.data.localeCompare(b.data) || a.odometro - b.odometro

const soma = (xs: number[]) => xs.reduce((t, x) => t + x, 0)

export function resumoPeriodo(
  abastecimentos: Abastecimento[],
  despesas: Despesa[],
  de: string,
  ate: string,
): ResumoPeriodo {
  const ordenados = [...abastecimentos].sort(porDataEOdometro)
  const noPeriodo = ordenados.filter((a) => a.data >= de && a.data <= ate)
  const anteriores = ordenados.filter((a) => a.data < de)

  let kmRodados = 0
  if (noPeriodo.length > 0) {
    const ultimo = noPeriodo[noPeriodo.length - 1]
    const base = anteriores.length > 0 ? anteriores[anteriores.length - 1] : noPeriodo[0]
    kmRodados = ultimo.odometro - base.odometro
  }

  const litros = soma(noPeriodo.map((a) => a.litros))
  const gastoCombustivel = soma(noPeriodo.map((a) => a.valorPago))
  const gastoDespesas = soma(
    expandirParcelas(despesas).filter((d) => d.data >= de && d.data <= ate).map((d) => d.valor),
  )

  return {
    kmRodados,
    litros,
    gastoCombustivel,
    gastoDespesas,
    precoMedioPorLitro: litros > 0 ? gastoCombustivel / litros : null,
    custoPorKmCombustivel: kmRodados > 0 ? gastoCombustivel / kmRodados : null,
    custoTotalUso: kmRodados > 0 ? (gastoCombustivel + gastoDespesas) / kmRodados : null,
  }
}

export function consumoPorMes(intervalos: Intervalo[]): { mes: string; kmPorL: number }[] {
  const meses = new Map<string, { km: number; litros: number }>()
  for (const i of intervalos) {
    const mes = i.fim.data.slice(0, 7)
    const acc = meses.get(mes) ?? { km: 0, litros: 0 }
    acc.km += i.km
    acc.litros += i.litros
    meses.set(mes, acc)
  }
  return [...meses.entries()]
    .filter(([, v]) => v.litros > 0)
    .map(([mes, v]) => ({ mes, kmPorL: v.km / v.litros }))
    .sort((a, b) => a.mes.localeCompare(b.mes))
}

export function consumoPorTipo(
  intervalos: Intervalo[],
): Record<TipoCombustivel | 'misto', { km: number; litros: number; kmPorL: number | null }> {
  const acc: Record<TipoCombustivel | 'misto', { km: number; litros: number }> = {
    gasolina_comum: { km: 0, litros: 0 },
    gasolina_aditivada: { km: 0, litros: 0 },
    etanol: { km: 0, litros: 0 },
    misto: { km: 0, litros: 0 },
  }
  for (const i of intervalos) {
    const chave = i.classificacao === 'puro' && i.tipo ? i.tipo : 'misto'
    acc[chave].km += i.km
    acc[chave].litros += i.litros
  }
  const saida = {} as Record<
    TipoCombustivel | 'misto',
    { km: number; litros: number; kmPorL: number | null }
  >
  for (const chave of Object.keys(acc) as (TipoCombustivel | 'misto')[]) {
    const { km, litros } = acc[chave]
    saida[chave] = { km, litros, kmPorL: litros > 0 ? km / litros : null }
  }
  return saida
}

export function consumoMedio(intervalos: Intervalo[], ultimos: number): number | null {
  if (ultimos <= 0) return null
  const recentes = intervalos.slice(-ultimos)
  const litros = soma(recentes.map((i) => i.litros))
  if (litros <= 0) return null
  return soma(recentes.map((i) => i.km)) / litros
}
