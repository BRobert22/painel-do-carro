import type { PecaCadastro } from '../db/repos/pecas'
import type { TrocaListada } from '../db/repos/trocas'
import { CATALOGO_PECAS, GRUPOS_PECAS, normalizarNome } from '../domain/catalogo-pecas'
import { resumirPeca, type ResumoPeca } from '../domain/pecas'
import type { Vencimento } from '../domain/vencimentos'
import { detalharVencimento } from './vencimento-view'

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

export interface ItemAtencao {
  origem: 'peca' | 'vencimento'
  id: number
  nome: string
  situacao: 'vencido' | 'proximo'
  texto: string
  /** 0 a 1 (pode passar de 1 para peça); null quando não há intervalo conhecido. */
  progresso: number | null
}

const LIMITE_PROXIMO = 80
const LIMITE_VENCIDO = 100
const numeroBR = (n: number) => n.toLocaleString('pt-BR')

function itemDaPeca(r: ResumoPeca): ItemAtencao | null {
  const u = r.emUso
  if (!u) return null
  const pKm = u.percentualKm ?? -1
  const pMeses = u.percentualMeses ?? -1
  const consumoMax = Math.max(pKm, pMeses)
  if (consumoMax < LIMITE_PROXIMO) return null
  const texto =
    pMeses >= pKm
      ? `${numeroBR(u.meses)} de ${r.peca.vidaUtilMeses} meses`
      : `${numeroBR(u.kmRodados ?? 0)} km de ${numeroBR(r.peca.vidaUtilKm ?? 0)} km`
  return {
    origem: 'peca',
    id: r.peca.id,
    nome: r.peca.nome,
    situacao: consumoMax >= LIMITE_VENCIDO ? 'vencido' : 'proximo',
    texto,
    progresso: consumoMax / 100,
  }
}

/** O que está perto de vencer: peças com 80% ou mais da vida útil e vencimentos atrasados ou próximos. */
export function itensAtencao(
  resumos: ResumoPeca[],
  vencimentos: Vencimento[],
  hoje: string,
  odometro: number | null,
): ItemAtencao[] {
  const deVencimentos = vencimentos.flatMap((v): ItemAtencao[] => {
    const d = detalharVencimento(v, hoje, odometro ?? 0)
    if (d.situacao === 'ok') return []
    return [{ origem: 'vencimento', id: v.id, nome: v.descricao, situacao: d.situacao, texto: d.falta, progresso: d.progresso ?? (d.situacao === 'vencido' ? 1 : null) }]
  })
  const dePecas = resumos.flatMap((r) => itemDaPeca(r) ?? [])
  const peso = { vencido: 0, proximo: 1 } as const
  return [...dePecas, ...deVencimentos].sort(
    (a, b) =>
      peso[a.situacao] - peso[b.situacao] ||
      (b.progresso ?? -1) - (a.progresso ?? -1) ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  )
}

/** Peça trocada mais de uma vez: dá para saber quanto ela costuma durar. */
export const ehRecorrente = (r: ResumoPeca): boolean => r.duracoes.length >= 1

/** Sem troca e sem vida útil esperada: nada a mostrar além do nome. */
export function dividirSemRegistro(resumos: ResumoPeca[]): { comRegistro: ResumoPeca[]; semRegistro: ResumoPeca[] } {
  const vazia = (r: ResumoPeca) => r.emUso === null && r.peca.vidaUtilKm === null && r.peca.vidaUtilMeses === null
  return { comRegistro: resumos.filter((r) => !vazia(r)), semRegistro: resumos.filter(vazia) }
}
