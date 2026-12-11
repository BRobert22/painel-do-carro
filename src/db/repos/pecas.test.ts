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
  it('a semente cria as peças comuns uma única vez', async () => {
    await semear()
    const nomes = (await listarPecas()).map((p) => p.nome)
    expect(nomes).toEqual(['Bateria', 'Correia dentada', 'Óleo e filtro', 'Pastilhas de freio', 'Pneus'])
  })

  it('recusa nome duplicado sem diferenciar maiúsculas', async () => {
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
    const [primeira] = await listarPecas()
    await desativarPeca(primeira.id)
    expect((await listarPecas()).some((p) => p.id === primeira.id)).toBe(false)
    expect((await listarPecas(true)).some((p) => p.id === primeira.id && !p.ativa)).toBe(true)
    await reativarPeca(primeira.id)
    expect((await listarPecas()).some((p) => p.id === primeira.id)).toBe(true)
  })
})
