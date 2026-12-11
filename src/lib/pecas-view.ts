import type { PecaCadastro } from '../db/repos/pecas'
import type { TrocaListada } from '../db/repos/trocas'
import { resumirPeca, type ResumoPeca } from '../domain/pecas'

const consumo = (r: ResumoPeca) => Math.max(r.emUso?.percentualKm ?? -1, r.emUso?.percentualMeses ?? -1)

/**
 * Uma entrada por peça ativa, mais as inativas que têm trocas. Primeiro as que mais
 * consumiram da vida útil esperada; sem meta ou sem troca vão para o fim, por nome.
 */
export function montarPecas(
  pecas: PecaCadastro[],
  trocas: TrocaListada[],
  hoje: string,
  odometroAtual: number | null,
): ResumoPeca[] {
  return pecas
    .map((p) => ({ p, trocas: trocas.filter((t) => t.pecaId === p.id) }))
    .filter(({ p, trocas: ts }) => p.ativa || ts.length > 0)
    .map(({ p, trocas: ts }) => resumirPeca(p, ts, hoje, odometroAtual))
    .sort((a, b) => consumo(b) - consumo(a) || a.peca.nome.localeCompare(b.peca.nome, 'pt-BR'))
}

/** Troca que gerou a despesa, se houver (a despesa se edita pela troca, não pelo formulário de despesa). */
export function trocaDaDespesa(trocas: TrocaListada[], despesaId: number): number | null {
  return trocas.find((t) => t.despesaId === despesaId)?.id ?? null
}
