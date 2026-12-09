import type { Abastecimento, TipoCombustivel } from './tipos'

export interface Intervalo {
  inicio: Abastecimento
  fim: Abastecimento
  km: number
  litros: number
  kmPorL: number
  classificacao: 'puro' | 'misto'
  tipo: TipoCombustivel | null
}

export function calcularIntervalos(abastecimentos: Abastecimento[]): Intervalo[] {
  const ordenados = [...abastecimentos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )

  const intervalos: Intervalo[] = []
  let inicio: Abastecimento | null = null
  let litros = 0
  let tipos = new Set<TipoCombustivel>()

  for (const ab of ordenados) {
    if (inicio) {
      litros += ab.litros
      tipos.add(ab.tipo)
    }
    if (!ab.tanqueCheio) continue
    if (inicio) {
      const km = ab.odometro - inicio.odometro
      const puro = tipos.size === 1
      intervalos.push({
        inicio,
        fim: ab,
        km,
        litros,
        kmPorL: km / litros,
        classificacao: puro ? 'puro' : 'misto',
        tipo: puro ? ab.tipo : null,
      })
    }
    inicio = ab
    litros = 0
    tipos = new Set([ab.tipo])
  }

  return intervalos
}
