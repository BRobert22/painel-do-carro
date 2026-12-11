import type { Abastecimento, Despesa } from './tipos'

/** Maior odômetro conhecido: abastecimentos, despesas com odômetro, trocas e o inicial do veículo. */
export function odometroAtual(
  abastecimentos: Pick<Abastecimento, 'odometro'>[],
  despesas: Pick<Despesa, 'odometro'>[] = [],
  odometroInicial: number | null = null,
  trocas: { odometro: number }[] = [],
): number | null {
  const todos = [
    ...abastecimentos.map((a) => a.odometro),
    ...despesas.flatMap((d) => (d.odometro === null ? [] : [d.odometro])),
    ...trocas.map((t) => t.odometro),
    ...(odometroInicial === null ? [] : [odometroInicial]),
  ]
  return todos.length > 0 ? Math.max(...todos) : null
}
