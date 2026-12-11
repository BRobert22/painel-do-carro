import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { semear } from '../seed'
import {
  atualizarPeca,
  criarPeca,
  desativarPeca,
  ehNomeDuplicado,
  listarPecas,
  reativarPeca,
} from './pecas'

beforeAll(async () => {
  await aplicarMigracoes()
})

beforeEach(async () => {
  await sql`TRUNCATE troca, peca, abastecimento, despesa, vencimento, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
})

afterAll(async () => {
  await sql.end()
})

describe('repositório de peças', () => {
  it('a semente não cadastra peças: o catálogo as oferece e elas nascem quando usadas', async () => {
    expect(await listarPecas()).toEqual([])
  })

  it('guarda o grupo da peça', async () => {
    const p = await criarPeca({ nome: 'Pastilhas de freio', vidaUtilKm: 30_000, vidaUtilMeses: null, grupo: 'Freios' })
    expect(p.grupo).toBe('Freios')
    expect((await listarPecas())[0].grupo).toBe('Freios')
  })

  it('recusa nome duplicado sem diferenciar maiúsculas', async () => {
    await criarPeca({ nome: 'Óleo e filtro', vidaUtilKm: null, vidaUtilMeses: null })
    await expect(criarPeca({ nome: 'óleo e filtro', vidaUtilKm: null, vidaUtilMeses: null })).rejects.toSatisfy(
      ehNomeDuplicado,
    )
  })

  it('guarda a vida útil e permite atualizar', async () => {
    const p = await criarPeca({ nome: 'Palhetas', vidaUtilKm: null, vidaUtilMeses: 12 })
    expect([p.vidaUtilKm, p.vidaUtilMeses, p.ativa]).toEqual([null, 12, true])
    await atualizarPeca(p.id, { nome: 'Palhetas do limpador', vidaUtilKm: 20000, vidaUtilMeses: null })
    const depois = (await listarPecas()).find((x) => x.id === p.id)!
    expect([depois.nome, depois.vidaUtilKm, depois.vidaUtilMeses]).toEqual(['Palhetas do limpador', 20000, null])
  })

  it('desativar não apaga: some da lista padrão e volta com reativar', async () => {
    const primeira = await criarPeca({ nome: 'Bateria', vidaUtilKm: null, vidaUtilMeses: 36 })
    await desativarPeca(primeira.id)
    expect((await listarPecas()).some((p) => p.id === primeira.id)).toBe(false)
    expect((await listarPecas(true)).some((p) => p.id === primeira.id && !p.ativa)).toBe(true)
    await reativarPeca(primeira.id)
    expect((await listarPecas()).some((p) => p.id === primeira.id)).toBe(true)
  })
})
