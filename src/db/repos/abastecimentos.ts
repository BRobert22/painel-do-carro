import { asc, eq } from 'drizzle-orm'
import type { Abastecimento, NovoAbastecimento } from '../../domain/tipos'
import { db } from '../client'
import { paraNumero } from '../numero'
import { abastecimento } from '../schema'
import { obterVeiculoId } from './veiculo'

type Linha = typeof abastecimento.$inferSelect

function mapear(l: Linha): Abastecimento {
  return {
    id: l.id,
    data: l.data,
    odometro: l.odometro,
    litros: paraNumero(l.litros),
    valorPago: paraNumero(l.valorPago),
    tipo: l.tipo,
    tanqueCheio: l.tanqueCheio,
    precoTabela: paraNumero(l.precoTabela),
  }
}

function valores(n: NovoAbastecimento) {
  return {
    data: n.data,
    odometro: n.odometro,
    litros: String(n.litros),
    valorPago: String(n.valorPago),
    tipo: n.tipo,
    tanqueCheio: n.tanqueCheio,
    precoTabela: n.precoTabela === null ? null : String(n.precoTabela),
  }
}

export async function listarAbastecimentos(): Promise<Abastecimento[]> {
  const veiculoId = await obterVeiculoId()
  const linhas = await db
    .select()
    .from(abastecimento)
    .where(eq(abastecimento.veiculoId, veiculoId))
    .orderBy(asc(abastecimento.data), asc(abastecimento.odometro), asc(abastecimento.id))
  return linhas.map(mapear)
}

export async function criarAbastecimento(n: NovoAbastecimento): Promise<Abastecimento> {
  const veiculoId = await obterVeiculoId()
  const [l] = await db
    .insert(abastecimento)
    .values({ veiculoId, ...valores(n) })
    .returning()
  return mapear(l)
}

export async function atualizarAbastecimento(id: number, n: NovoAbastecimento): Promise<void> {
  await db.update(abastecimento).set(valores(n)).where(eq(abastecimento.id, id))
}

export async function excluirAbastecimento(id: number): Promise<void> {
  await db.delete(abastecimento).where(eq(abastecimento.id, id))
}
