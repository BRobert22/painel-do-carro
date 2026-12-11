import type { Abastecimento, Despesa } from './tipos'

/** Maior odômetro conhecido: abastecimentos, despesas com odômetro e o inicial do veículo. */
export function odometroAtual(
  abastecimentos: Pick<Abastecimento, 'odometro'>[],
  despesas: Pick<Despesa, 'odometro'>[] = [],
  odometroInicial: number | null = null,
): number | null {
  const todos = [
    ...abastecimentos.map((a) => a.odometro),
    ...despesas.flatMap((d) => (d.odometro === null ? [] : [d.odometro])),
    ...(odometroInicial === null ? [] : [odometroInicial]),
  ]
  return todos.length > 0 ? Math.max(...todos) : null
}
