import { and, asc, eq, or, sql } from 'drizzle-orm'
import { gerarProximo, type Vencimento } from '../../domain/vencimentos'
import { db } from '../client'
import { paraNumero } from '../numero'
import { categoria, despesa, vencimento } from '../schema'
import { obterVeiculoId } from './veiculo'

/** O vencimento não existe ou já foi pago (condição esperada, distinta de falha de infraestrutura). */
export class VencimentoIndisponivelError extends Error {}

type Linha = {
  id: number
  descricao: string
  categoria: string
  dataAlvo: string | null
  odometroAlvo: number | null
  recorrente: boolean
  intervaloMeses: number | null
  intervaloKm: number | null
  valorEstimado: string | null
  pago: boolean
}

const colunas = {
  id: vencimento.id,
  descricao: vencimento.descricao,
  categoria: categoria.nome,
  dataAlvo: vencimento.dataAlvo,
  odometroAlvo: vencimento.odometroAlvo,
  recorrente: vencimento.recorrente,
  intervaloMeses: vencimento.intervaloMeses,
  intervaloKm: vencimento.intervaloKm,
  valorEstimado: vencimento.valorEstimado,
  pago: vencimento.pago,
}

function mapear(l: Linha): Vencimento {
  return { ...l, valorEstimado: paraNumero(l.valorEstimado) }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function categoriaIdPorNome(ex: Pick<Tx, 'select'>, nome: string): Promise<number> {
  const [c] = await ex
    .select({ id: categoria.id })
    .from(categoria)
    .where(sql`lower(${categoria.nome}) = lower(${nome.trim()})`)
  if (!c) throw new Error(`Categoria não encontrada: ${nome}`)
  return c.id
}

export async function listarVencimentosAbertos(): Promise<Vencimento[]> {
  const veiculoId = await obterVeiculoId()
  const linhas = await db
    .select(colunas)
    .from(vencimento)
    .innerJoin(categoria, eq(vencimento.categoriaId, categoria.id))
    .where(and(eq(vencimento.veiculoId, veiculoId), eq(vencimento.pago, false)))
    .orderBy(asc(vencimento.dataAlvo), asc(vencimento.id))
  return linhas.map(mapear)
}

function valoresInsercao(v: Omit<Vencimento, 'id' | 'pago'>, categoriaId: number, pecaId: number | null = null) {
  return {
    pecaId,
    descricao: v.descricao,
    categoriaId,
    dataAlvo: v.dataAlvo,
    odometroAlvo: v.odometroAlvo,
    recorrente: v.recorrente,
    intervaloMeses: v.intervaloMeses,
    intervaloKm: v.intervaloKm,
    valorEstimado: v.valorEstimado === null ? null : String(v.valorEstimado),
  }
}

/** Resolve a categoria pelo nome (sem diferenciar maiúsculas); lança se não existir. */
export async function criarVencimento(
  v: Omit<Vencimento, 'id' | 'pago'> & { pecaId?: number | null },
): Promise<Vencimento> {
  const veiculoId = await obterVeiculoId()
  const categoriaId = await categoriaIdPorNome(db, v.categoria)
  const [criado] = await db
    .insert(vencimento)
    .values({ veiculoId, ...valoresInsercao(v, categoriaId, v.pecaId ?? null) })
    .returning({ id: vencimento.id })
  const [l] = await db
    .select(colunas)
    .from(vencimento)
    .innerJoin(categoria, eq(vencimento.categoriaId, categoria.id))
    .where(eq(vencimento.id, criado.id))
  return mapear(l)
}

/**
 * Marca como pagos os vencimentos abertos da peça (pelo vínculo `pecaId` ou, nos antigos, pela descrição),
 * sem criar despesa nem próximo: a troca já cumpriu o prazo.
 */
export async function concluirVencimentosAbertos(descricao: string, pecaId?: number | null): Promise<void> {
  const veiculoId = await obterVeiculoId()
  const daPeca = pecaId == null ? eq(vencimento.descricao, descricao) : or(eq(vencimento.descricao, descricao), eq(vencimento.pecaId, pecaId))
  await db
    .update(vencimento)
    .set({ pago: true })
    .where(and(eq(vencimento.veiculoId, veiculoId), daPeca, eq(vencimento.pago, false)))
}

export async function excluirVencimento(id: number): Promise<void> {
  await db.delete(vencimento).where(eq(vencimento.id, id))
}

/** Despesa + pago + próximo vencimento (se recorrente) numa única transação. */
export async function marcarComoPago(
  id: number,
  pagamento: { data: string; odometro: number; valor: number },
): Promise<void> {
  await db.transaction(async (tx) => {
    const [linha] = await tx
      .select({ ...colunas, categoriaId: vencimento.categoriaId, veiculoId: vencimento.veiculoId, pecaId: vencimento.pecaId })
      .from(vencimento)
      .innerJoin(categoria, eq(vencimento.categoriaId, categoria.id))
      .where(eq(vencimento.id, id))
      .for('update', { of: vencimento })
    if (!linha) throw new VencimentoIndisponivelError('Vencimento não encontrado')
    if (linha.pago) throw new VencimentoIndisponivelError('Vencimento já está pago')
    const v = mapear(linha)

    await tx.insert(despesa).values({
      veiculoId: linha.veiculoId,
      data: pagamento.data,
      odometro: pagamento.odometro,
      categoriaId: linha.categoriaId,
      descricao: v.descricao,
      valor: String(pagamento.valor),
      fornecedor: null,
    })
    await tx.update(vencimento).set({ pago: true }).where(eq(vencimento.id, id))

    const proximo = gerarProximo(v, pagamento)
    if (proximo) {
      await tx
        .insert(vencimento)
        .values({ veiculoId: linha.veiculoId, ...valoresInsercao(proximo, linha.categoriaId, linha.pecaId) })
    }
  })
}
