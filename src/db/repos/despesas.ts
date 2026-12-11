import { desc, eq } from 'drizzle-orm'
import type { Despesa } from '../../domain/tipos'
import { db } from '../client'
import { paraNumero } from '../numero'
import { categoria, despesa, troca } from '../schema'
import { obterVeiculoId } from './veiculo'

export interface NovaDespesa {
  data: string
  odometro: number | null
  categoriaId: number
  descricao: string
  valor: number
  fornecedor: string | null
  parcelas: number
}

/** Despesa com o id da categoria, para a tela de edição. */
export type DespesaListada = Despesa & { categoriaId: number }

function valores(n: NovaDespesa) {
  return {
    data: n.data,
    odometro: n.odometro,
    categoriaId: n.categoriaId,
    descricao: n.descricao,
    valor: String(n.valor),
    fornecedor: n.fornecedor,
    parcelas: n.parcelas,
  }
}

const colunas = {
  id: despesa.id,
  data: despesa.data,
  odometro: despesa.odometro,
  categoriaId: despesa.categoriaId,
  categoria: categoria.nome,
  descricao: despesa.descricao,
  valor: despesa.valor,
  fornecedor: despesa.fornecedor,
  parcelas: despesa.parcelas,
}

type Linha = {
  id: number
  data: string
  odometro: number | null
  categoriaId: number
  categoria: string
  descricao: string
  valor: string
  fornecedor: string | null
  parcelas: number
}

function mapear(l: Linha): DespesaListada {
  return { ...l, valor: paraNumero(l.valor) }
}

export async function listarDespesas(): Promise<DespesaListada[]> {
  const veiculoId = await obterVeiculoId()
  const linhas = await db
    .select(colunas)
    .from(despesa)
    .innerJoin(categoria, eq(despesa.categoriaId, categoria.id))
    .where(eq(despesa.veiculoId, veiculoId))
    .orderBy(desc(despesa.data), desc(despesa.id))
  return linhas.map(mapear)
}

export async function criarDespesa(n: NovaDespesa): Promise<Despesa> {
  const veiculoId = await obterVeiculoId()
  const [criada] = await db
    .insert(despesa)
    .values({ veiculoId, ...valores(n) })
    .returning({ id: despesa.id })
  const [l] = await db
    .select(colunas)
    .from(despesa)
    .innerJoin(categoria, eq(despesa.categoriaId, categoria.id))
    .where(eq(despesa.id, criada.id))
  return mapear(l)
}

export async function atualizarDespesa(id: number, n: NovaDespesa): Promise<void> {
  await db.update(despesa).set(valores(n)).where(eq(despesa.id, id))
}

/** Uma troca ligada à despesa continua existindo, só sem o valor lançado como despesa. */
export async function excluirDespesa(id: number): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(troca).set({ despesaId: null, valor: null }).where(eq(troca.despesaId, id))
    await tx.delete(despesa).where(eq(despesa.id, id))
  })
}
