import { diasEntre } from './vencimentos'

export interface Estimativa {
  odometro: number
  /** Datas dos abastecimentos que delimitam a estimativa. */
  entre: { de: string; ate: string }
}

/**
 * Estima o odômetro numa data passada, por interpolação linear entre o abastecimento
 * imediatamente anterior e o imediatamente posterior. Fora do intervalo coberto pelos
 * abastecimentos não há estimativa (seria extrapolar). Odômetros que andam para trás
 * (erros de digitação) são descartados antes de interpolar.
 */
export function estimarOdometro(
  data: string,
  abastecimentos: { data: string; odometro: number }[],
): Estimativa | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null
  const ordenados = [...abastecimentos].sort((a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro)
  const crescentes: typeof ordenados = []
  for (const a of ordenados) {
    const ultimo = crescentes[crescentes.length - 1]
    if (!ultimo || a.odometro >= ultimo.odometro) crescentes.push(a)
  }
  const exato = crescentes.find((a) => a.data === data)
  if (exato) return { odometro: exato.odometro, entre: { de: exato.data, ate: exato.data } }
  const depois = crescentes.findIndex((a) => a.data > data)
  if (depois <= 0) return null
  const antes = crescentes[depois - 1]
  const prox = crescentes[depois]
  const total = diasEntre(antes.data, prox.data)
  const ate = diasEntre(antes.data, data)
  const odometro = Math.round(antes.odometro + ((prox.odometro - antes.odometro) * ate) / total)
  return { odometro, entre: { de: antes.data, ate: prox.data } }
}
