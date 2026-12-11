import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { semear } from '../seed'
import { listarCategorias } from './categorias'
import { atualizarDespesa, criarDespesa, excluirDespesa, listarDespesas, type NovaDespesa } from './despesas'

let manutencaoId = 0
let seguroId = 0

function base(): NovaDespesa {
  return {
    data: '2025-03-15',
    odometro: null,
    categoriaId: manutencaoId,
    descricao: 'Troca de óleo',
    valor: 289.9,
    fornecedor: null,
    parcelas: 1,
  }
}

beforeAll(async () => {
  await aplicarMigracoes()
})

beforeEach(async () => {
  await sql`TRUNCATE abastecimento, despesa, vencimento, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
  const cats = await listarCategorias()
  manutencaoId = cats.find((c) => c.nome === 'Manutenção')!.id
  seguroId = cats.find((c) => c.nome === 'Seguro')!.id
})

afterAll(async () => {
  await sql.end()
})

describe('repositório de despesas', () => {
  it('criar com odômetro null e fornecedor null', async () => {
    const d = await criarDespesa(base())
    expect(d.odometro).toBeNull()
    expect(d.fornecedor).toBeNull()
    expect(d.valor).toBe(289.9)
    expect(typeof d.valor).toBe('number')
    expect(d.data).toBe('2025-03-15')
  })

  it('listar devolve categoria pelo nome, mais novas primeiro', async () => {
    await criarDespesa({ ...base(), data: '2025-01-01' })
    await criarDespesa({ ...base(), data: '2025-05-01', categoriaId: seguroId, odometro: 5000, fornecedor: 'Porto' })
    const lista = await listarDespesas()
    expect(lista.map((d) => [d.data, d.categoria])).toEqual([
      ['2025-05-01', 'Seguro'],
      ['2025-01-01', 'Manutenção'],
    ])
    expect(lista[0].odometro).toBe(5000)
    expect(lista[0].fornecedor).toBe('Porto')
    expect(lista[0].categoriaId).toBe(seguroId)
  })

  it('atualizar e excluir', async () => {
    const a = await criarDespesa(base())
    const b = await criarDespesa({ ...base(), data: '2025-04-01' })
    await atualizarDespesa(a.id, { ...base(), valor: 100, categoriaId: seguroId, fornecedor: 'X', odometro: 123 })
    let lista = await listarDespesas()
    const ea = lista.find((d) => d.id === a.id)!
    expect([ea.valor, ea.categoria, ea.fornecedor, ea.odometro]).toEqual([100, 'Seguro', 'X', 123])
    await excluirDespesa(a.id)
    lista = await listarDespesas()
    expect(lista.map((d) => d.id)).toEqual([b.id])
  })

  it('guarda e devolve o número de parcelas (padrão 1)', async () => {
    const parcelada = await criarDespesa({ ...base(), valor: 2400, parcelas: 10 })
    expect(parcelada.parcelas).toBe(10)
    expect(parcelada.valor).toBe(2400)
    const avista = await criarDespesa(base())
    expect(avista.parcelas).toBe(1)
    await atualizarDespesa(avista.id, { ...base(), parcelas: 3 })
    expect((await listarDespesas()).find((d) => d.id === avista.id)!.parcelas).toBe(3)
  })
})
