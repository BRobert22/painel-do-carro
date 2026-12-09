import { asc, eq } from 'drizzle-orm'
import { db } from '../client'
import { categoria } from '../schema'

export interface Categoria {
  id: number
  nome: string
  ativa: boolean
}

export async function listarCategorias(incluirInativas = false): Promise<Categoria[]> {
  const q = db.select().from(categoria)
  const linhas = await (incluirInativas ? q : q.where(eq(categoria.ativa, true))).orderBy(
    asc(categoria.nome),
  )
  return linhas.map((l) => ({ id: l.id, nome: l.nome, ativa: l.ativa }))
}

/** Recusa nome duplicado (restrição unique do banco). */
export async function criarCategoria(nome: string): Promise<Categoria> {
  const [l] = await db.insert(categoria).values({ nome: nome.trim() }).returning()
  return { id: l.id, nome: l.nome, ativa: l.ativa }
}

export async function renomearCategoria(id: number, nome: string): Promise<void> {
  await db.update(categoria).set({ nome: nome.trim() }).where(eq(categoria.id, id))
}

/** Nunca apaga: despesas antigas mantêm a categoria. */
export async function desativarCategoria(id: number): Promise<void> {
  await db.update(categoria).set({ ativa: false }).where(eq(categoria.id, id))
}

export async function reativarCategoria(id: number): Promise<void> {
  await db.update(categoria).set({ ativa: true }).where(eq(categoria.id, id))
}

/** Detecta violação de unicidade (Postgres 23505), inclusive embrulhada pelo Drizzle. */
export function ehNomeDuplicado(e: unknown): boolean {
  let atual: unknown = e
  for (let i = 0; i < 4 && atual && typeof atual === 'object'; i++) {
    if ((atual as { code?: string }).code === '23505') return true
    atual = (atual as { cause?: unknown }).cause
  }
  return false
}
