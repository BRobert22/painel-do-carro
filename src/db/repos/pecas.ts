import { eq } from 'drizzle-orm'
import type { PecaBase } from '../../domain/pecas'
import { db } from '../client'
import { peca } from '../schema'
import { ehNomeDuplicado } from './categorias'

export { ehNomeDuplicado }

export type PecaCadastro = PecaBase & { ativa: boolean; grupo: string | null }

export interface NovaPeca {
  nome: string
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
  grupo?: string | null
}

const mapear = (l: typeof peca.$inferSelect): PecaCadastro => ({
  id: l.id,
  nome: l.nome,
  ativa: l.ativa,
  vidaUtilKm: l.vidaUtilKm,
  vidaUtilMeses: l.vidaUtilMeses,
  grupo: l.grupo,
})

export async function listarPecas(incluirInativas = false): Promise<PecaCadastro[]> {
  const q = db.select().from(peca)
  const linhas = await (incluirInativas ? q : q.where(eq(peca.ativa, true)))
  return linhas.map(mapear).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/** Recusa nome duplicado (restrição unique do banco, sem diferenciar maiúsculas). */
export async function criarPeca(n: NovaPeca): Promise<PecaCadastro> {
  const [l] = await db
    .insert(peca)
    .values({
      nome: n.nome.trim(),
      vidaUtilKm: n.vidaUtilKm,
      vidaUtilMeses: n.vidaUtilMeses,
      grupo: n.grupo ?? null,
    })
    .returning()
  return mapear(l)
}

export async function atualizarPeca(id: number, n: NovaPeca): Promise<void> {
  await db
    .update(peca)
    .set({ nome: n.nome.trim(), vidaUtilKm: n.vidaUtilKm, vidaUtilMeses: n.vidaUtilMeses })
    .where(eq(peca.id, id))
}

/** Nunca apaga: trocas antigas mantêm a peça. */
export async function desativarPeca(id: number): Promise<void> {
  await db.update(peca).set({ ativa: false }).where(eq(peca.id, id))
}

export async function reativarPeca(id: number): Promise<void> {
  await db.update(peca).set({ ativa: true }).where(eq(peca.id, id))
}
