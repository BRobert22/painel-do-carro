import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { NovoAbastecimento } from '../../domain/tipos'
import { sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { semear } from '../seed'
import {
  atualizarAbastecimento,
  criarAbastecimento,
  excluirAbastecimento,
  listarAbastecimentos,
} from './abastecimentos'

const base: NovoAbastecimento = {
  data: '2024-12-31',
  odometro: 1000,
  litros: 33.2,
  valorPago: 200.5,
  tipo: 'gasolina_comum',
  tanqueCheio: true,
  precoTabela: 6.039,
}

beforeAll(async () => {
  await aplicarMigracoes()
})

beforeEach(async () => {
  await sql`TRUNCATE abastecimento, despesa, vencimento, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
})

afterAll(async () => {
  await sql.end()
})

describe('repositório de abastecimentos', () => {
  it('criar e listar devolve números e a data inalterada', async () => {
    const criado = await criarAbastecimento(base)
    expect(criado.data).toBe('2024-12-31')
    const [lido] = await listarAbastecimentos()
    expect(lido.data).toBe('2024-12-31')
    expect(lido.litros).toBe(33.2)
    expect(typeof lido.litros).toBe('number')
    expect(lido.valorPago).toBe(200.5)
    expect(lido.precoTabela).toBe(6.039)
    expect(lido.odometro).toBe(1000)
    expect(lido.tanqueCheio).toBe(true)
  })

  it('preço de tabela nulo volta como null', async () => {
    await criarAbastecimento({ ...base, precoTabela: null })
    const [lido] = await listarAbastecimentos()
    expect(lido.precoTabela).toBeNull()
  })

  it('listar ordena por data e depois odômetro', async () => {
    await criarAbastecimento({ ...base, data: '2025-01-10', odometro: 2000 })
    await criarAbastecimento({ ...base, data: '2025-01-05', odometro: 1500 })
    await criarAbastecimento({ ...base, data: '2025-01-05', odometro: 1200 })
    const lista = await listarAbastecimentos()
    expect(lista.map((a) => [a.data, a.odometro])).toEqual([
      ['2025-01-05', 1200],
      ['2025-01-05', 1500],
      ['2025-01-10', 2000],
    ])
  })

  it('atualizar e excluir alteram só o lançamento indicado', async () => {
    const a = await criarAbastecimento({ ...base, odometro: 1000 })
    const b = await criarAbastecimento({ ...base, data: '2025-02-01', odometro: 1500 })
    await atualizarAbastecimento(a.id, { ...base, odometro: 1111, litros: 40 })
    let lista = await listarAbastecimentos()
    expect(lista.find((x) => x.id === a.id)?.odometro).toBe(1111)
    expect(lista.find((x) => x.id === a.id)?.litros).toBe(40)
    expect(lista.find((x) => x.id === b.id)).toEqual(b)
    await excluirAbastecimento(a.id)
    lista = await listarAbastecimentos()
    expect(lista).toEqual([b])
  })
})
