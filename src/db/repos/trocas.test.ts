import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { semear } from '../seed'
import { listarCategorias } from './categorias'
import { excluirDespesa, listarDespesas } from './despesas'
import { criarPeca } from './pecas'
import { atualizarTroca, criarTroca, excluirTroca, listarTrocas, type NovaTroca } from './trocas'

let manutencaoId = 0
let oleoId = 0

const base = (o: Partial<NovaTroca> = {}): NovaTroca => ({
  pecaId: oleoId,
  data: '2026-12-01',
  odometro: 80_000,
  observacao: null,
  valor: null,
  ...o,
})

beforeAll(async () => {
  await aplicarMigracoes()
})

beforeEach(async () => {
  await sql`TRUNCATE troca, peca, abastecimento, despesa, vencimento, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
  manutencaoId = (await listarCategorias()).find((c) => c.nome === 'Manutenção')!.id
  oleoId = (await criarPeca({ nome: 'Óleo e filtro', vidaUtilKm: null, vidaUtilMeses: null })).id
})

afterAll(async () => {
  await sql.end()
})

describe('repositório de trocas', () => {
  it('guarda o km estimado e as parcelas da despesa ligada', async () => {
    const t = await criarTroca(base({ valor: 900, parcelas: 3, odometroEstimado: true }), manutencaoId)
    expect((await listarTrocas())[0]).toMatchObject({ id: t.id, odometroEstimado: true })
    expect((await listarDespesas())[0]).toMatchObject({ valor: 900, parcelas: 3 })
    await atualizarTroca(t.id, base({ valor: 900, parcelas: 3, odometro: 81_000 }), manutencaoId)
    expect((await listarTrocas())[0]).toMatchObject({ odometro: 81_000, odometroEstimado: false })
  })

  it('guarda e atualiza o código da peça', async () => {
    const t = await criarTroca(base({ codigo: '166200Y061' }), manutencaoId)
    expect((await listarTrocas())[0]).toMatchObject({ codigo: '166200Y061' })
    await atualizarTroca(t.id, base({ codigo: null }), manutencaoId)
    expect((await listarTrocas())[0].codigo).toBeNull()
  })

  it('troca sem valor não cria despesa', async () => {
    const t = await criarTroca(base(), manutencaoId)
    expect(t.despesaId).toBeNull()
    expect(t.valor).toBeNull()
    expect(await listarDespesas()).toHaveLength(0)
  })

  it('troca com valor cria a despesa de Manutenção ligada', async () => {
    const t = await criarTroca(base({ valor: 289.9 }), manutencaoId)
    const despesas = await listarDespesas()
    expect(despesas).toHaveLength(1)
    expect(despesas[0]).toMatchObject({
      id: t.despesaId,
      categoria: 'Manutenção',
      descricao: 'Troca: Óleo e filtro',
      data: '2026-12-01',
      odometro: 80_000,
      valor: 289.9,
      parcelas: 1,
    })
    const [listada] = await listarTrocas()
    expect(listada).toMatchObject({ peca: 'Óleo e filtro', despesaId: t.despesaId, valor: 289.9 })
  })

  it('atualizar valor e data atualiza a despesa existente', async () => {
    const t = await criarTroca(base({ valor: 100 }), manutencaoId)
    await atualizarTroca(t.id, base({ valor: 150, data: '2026-12-05', odometro: 80_100 }), manutencaoId)
    const despesas = await listarDespesas()
    expect(despesas).toHaveLength(1)
    expect(despesas[0]).toMatchObject({ valor: 150, data: '2026-12-05', odometro: 80_100 })
  })

  it('atualizar para tirar o valor apaga a despesa; incluir cria', async () => {
    const t = await criarTroca(base({ valor: 100 }), manutencaoId)
    await atualizarTroca(t.id, base({ valor: null }), manutencaoId)
    expect(await listarDespesas()).toHaveLength(0)
    expect((await listarTrocas())[0].despesaId).toBeNull()
    await atualizarTroca(t.id, base({ valor: 90 }), manutencaoId)
    const despesas = await listarDespesas()
    expect(despesas).toHaveLength(1)
    expect((await listarTrocas())[0].despesaId).toBe(despesas[0].id)
  })

  it('excluir a troca apaga a despesa criada por ela e nenhuma outra', async () => {
    const outra = await criarTroca(base({ valor: 50, data: '2026-01-01' }), manutencaoId)
    const t = await criarTroca(base({ valor: 100 }), manutencaoId)
    await excluirTroca(t.id)
    const despesas = await listarDespesas()
    expect(despesas.map((d) => d.id)).toEqual([outra.despesaId])
    expect((await listarTrocas()).map((x) => x.id)).toEqual([outra.id])
  })

  it('excluir troca sem despesa não toca em outras despesas', async () => {
    const com = await criarTroca(base({ valor: 50, data: '2026-01-01' }), manutencaoId)
    const sem = await criarTroca(base(), manutencaoId)
    await excluirTroca(sem.id)
    expect((await listarDespesas()).map((d) => d.id)).toEqual([com.despesaId])
  })

  it('excluir a despesa ligada pelo Histórico mantém a troca, sem despesa', async () => {
    const t = await criarTroca(base({ valor: 100 }), manutencaoId)
    await excluirDespesa(t.despesaId!)
    const [depois] = await listarTrocas()
    expect(depois.id).toBe(t.id)
    expect(depois.despesaId).toBeNull()
    expect(await listarDespesas()).toHaveLength(0)
  })
})
