import type { PecaCadastro } from '../db/repos/pecas'
import type { TrocaListada } from '../db/repos/trocas'
import { CATALOGO_PECAS, GRUPOS_PECAS, normalizarNome } from '../domain/catalogo-pecas'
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

/** Resumos agrupados por sistema do carro, na ordem fixa dos grupos; a ordem de entrada se mantém dentro de cada um. */
export function agruparPorGrupo(
  resumos: ResumoPeca[],
  pecas: PecaCadastro[],
): { grupo: string; resumos: ResumoPeca[] }[] {
  const noCatalogo = new Map(CATALOGO_PECAS.map((c) => [normalizarNome(c.nome), c.grupo as string]))
  const grupoDe = (r: ResumoPeca) => {
    const p = pecas.find((x) => x.id === r.peca.id)
    return p?.grupo ?? noCatalogo.get(normalizarNome(r.peca.nome)) ?? 'Outros'
  }
  const porGrupo = new Map<string, ResumoPeca[]>()
  for (const r of resumos) {
    const g = grupoDe(r)
    porGrupo.set(g, [...(porGrupo.get(g) ?? []), r])
  }
  const ordem = (g: string) => {
    const i = (GRUPOS_PECAS as readonly string[]).indexOf(g)
    return i === -1 ? GRUPOS_PECAS.length : i
  }
  return [...porGrupo.entries()]
    .sort((a, b) => ordem(a[0]) - ordem(b[0]))
    .map(([grupo, rs]) => ({ grupo, resumos: rs }))
}
