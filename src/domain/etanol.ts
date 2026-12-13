import { calcularIntervalos } from './consumo'
import { consumoPorTipo } from './indicadores'
import type { Abastecimento } from './tipos'

/** Regra usual quando o histórico não permite calcular o índice do carro. */
const INDICE_PADRAO = 0.7

export interface LimiteEtanol {
  /** Preço por litro até o qual o etanol compensa. */
  limite: number
  /** km/L do etanol dividido pelo km/L da gasolina. */
  indice: number
  precoGasolina: number
  origem: 'historico' | 'padrao'
}

export function limiteEtanol(abastecimentos: Abastecimento[]): LimiteEtanol | null {
  const gasolina = abastecimentos
    .filter((a) => a.tipo !== 'etanol')
    .sort((a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro)
    .at(-1)
  if (!gasolina) return null
  const precoGasolina = gasolina.valorPago / gasolina.litros

  const { gasolina_comum: comum, gasolina_aditivada: aditivada, etanol } = consumoPorTipo(
    calcularIntervalos(abastecimentos),
  )
  const litros = comum.litros + aditivada.litros
  const kmPorLGasolina = litros > 0 ? (comum.km + aditivada.km) / litros : null
  const doHistorico = etanol.kmPorL !== null && kmPorLGasolina ? etanol.kmPorL / kmPorLGasolina : null
  const indice = doHistorico ?? INDICE_PADRAO
  return {
    limite: precoGasolina * indice,
    indice,
    precoGasolina,
    origem: doHistorico === null ? 'padrao' : 'historico',
  }
}
