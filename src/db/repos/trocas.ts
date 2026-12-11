import { desc, eq } from 'drizzle-orm'
import type { TrocaBase } from '../../domain/pecas'
import { db } from '../client'
import { paraNumero } from '../numero'
import { despesa, peca, troca } from '../schema'
import { obterVeiculoId } from './veiculo'

export interface NovaTroca {
  pecaId: number
  data: string
  odometro: number
  odometroEstimado?: boolean
  observacao: string | null
  codigo?: string | null
  valor: number | null
  /** Parcelas da despesa ligada (1 = à vista). */
  parcelas?: number
}

export type TrocaListada = TrocaBase & { peca: string; despesaId: number | null }

const colunas = {
  id: troca.id,
  pecaId: troca.pecaId,
  peca: peca.nome,
  data: troca.data,
  odometro: troca.odometro,
  odometroEstimado: troca.odometroEstimado,
  observacao: troca.observacao,
  codigo: troca.codigo,
  valor: troca.valor,
  despesaId: troca.despesaId,
}

type Transacao = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function nomeDaPeca(tx: Transacao, pecaId: number): Promise<string> {
  const [p] = await tx.select({ nome: peca.nome }).from(peca).where(eq(peca.id, pecaId))
  if (!p) throw new Error('Peça não encontrada')
  return p.nome
}

function valoresDespesa(n: NovaTroca, nomePeca: string, categoriaId: number) {
  return {
    data: n.data,
    odometro: n.odometro,
    categoriaId,
    descricao: `Troca: ${nomePeca}`,
    valor: String(n.valor),
    fornecedor: null,
    parcelas: n.parcelas ?? 1,
  }
}

async function ler(id: number): Promise<TrocaListada> {
  const [l] = await db.select(colunas).from(troca).innerJoin(peca, eq(troca.pecaId, peca.id)).where(eq(troca.id, id))
  return { ...l, valor: paraNumero(l.valor) }
}

export async function listarTrocas(): Promise<TrocaListada[]> {
  const veiculoId = await obterVeiculoId()
  const linhas = await db
    .select(colunas)
    .from(troca)
    .innerJoin(peca, eq(troca.pecaId, peca.id))
    .where(eq(troca.veiculoId, veiculoId))
    .orderBy(desc(troca.data), desc(troca.id))
  return linhas.map((l) => ({ ...l, valor: paraNumero(l.valor) }))
}

/** Com valor, cria também a despesa de Manutenção ligada, na mesma transação. */
export async function criarTroca(n: NovaTroca, categoriaManutencaoId: number): Promise<TrocaListada> {
  const veiculoId = await obterVeiculoId()
  const id = await db.transaction(async (tx) => {
    let despesaId: number | null = null
    if (n.valor !== null) {
      const nome = await nomeDaPeca(tx, n.pecaId)
      const [d] = await tx
        .insert(despesa)
        .values({ veiculoId, ...valoresDespesa(n, nome, categoriaManutencaoId) })
        .returning({ id: despesa.id })
      despesaId = d.id
    }
    const [t] = await tx
      .insert(troca)
      .values({
        veiculoId,
        pecaId: n.pecaId,
        data: n.data,
        odometro: n.odometro,
        odometroEstimado: n.odometroEstimado ?? false,
        observacao: n.observacao,
        codigo: n.codigo ?? null,
        valor: n.valor === null ? null : String(n.valor),
        despesaId,
      })
      .returning({ id: troca.id })
    return t.id
  })
  return ler(id)
}

/** Atualiza a troca e mantém a despesa ligada em sincronia: cria, atualiza ou remove conforme o valor. */
export async function atualizarTroca(id: number, n: NovaTroca, categoriaManutencaoId: number): Promise<void> {
  const veiculoId = await obterVeiculoId()
  await db.transaction(async (tx) => {
    const [atual] = await tx.select({ despesaId: troca.despesaId }).from(troca).where(eq(troca.id, id))
    if (!atual) throw new Error('Troca não encontrada')
    let despesaId = atual.despesaId
    const nome = n.valor !== null ? await nomeDaPeca(tx, n.pecaId) : ''
    if (n.valor !== null && despesaId !== null) {
      await tx
        .update(despesa)
        .set(valoresDespesa(n, nome, categoriaManutencaoId))
        .where(eq(despesa.id, despesaId))
    } else if (n.valor !== null) {
      const [d] = await tx
        .insert(despesa)
        .values({ veiculoId, ...valoresDespesa(n, nome, categoriaManutencaoId) })
        .returning({ id: despesa.id })
      despesaId = d.id
    }
    const removerDespesaId = n.valor === null ? atual.despesaId : null
    if (n.valor === null) despesaId = null
    await tx
      .update(troca)
      .set({
        pecaId: n.pecaId,
        data: n.data,
        odometro: n.odometro,
        odometroEstimado: n.odometroEstimado ?? false,
        observacao: n.observacao,
        codigo: n.codigo ?? null,
        valor: n.valor === null ? null : String(n.valor),
        despesaId,
      })
      .where(eq(troca.id, id))
    if (removerDespesaId !== null) await tx.delete(despesa).where(eq(despesa.id, removerDespesaId))
  })
}

/** Exclui a troca e a despesa criada por ela. */
export async function excluirTroca(id: number): Promise<void> {
  await db.transaction(async (tx) => {
    const [atual] = await tx.select({ despesaId: troca.despesaId }).from(troca).where(eq(troca.id, id))
    if (!atual) return
    await tx.delete(troca).where(eq(troca.id, id))
    if (atual.despesaId !== null) await tx.delete(despesa).where(eq(despesa.id, atual.despesaId))
  })
}

