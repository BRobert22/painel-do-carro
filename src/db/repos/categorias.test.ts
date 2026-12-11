import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { semear } from '../seed'
import {
  criarCategoria,
  desativarCategoria,
  ehNomeDuplicado,
  listarCategorias,
  reativarCategoria,
  renomearCategoria,
} from './categorias'
import { criarDespesa, listarDespesas } from './despesas'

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

describe('repositório de categorias', () => {
  it('criar, renomear e listar', async () => {
    const c = await criarCategoria('  Peças  ')
    expect(c.nome).toBe('Peças')
    expect(c.ativa).toBe(true)
    await renomearCategoria(c.id, 'Acessórios')
    const lista = await listarCategorias()
    expect(lista.find((x) => x.id === c.id)?.nome).toBe('Acessórios')
    expect(lista.some((x) => x.nome === 'Manutenção')).toBe(true)
  })

  it('nome duplicado é recusado', async () => {
    await expect(criarCategoria('Seguro')).rejects.toSatisfy(ehNomeDuplicado)
    const c = await criarCategoria('Nova')
    await expect(renomearCategoria(c.id, 'IPVA')).rejects.toSatisfy(ehNomeDuplicado)
  })

  it('nome duplicado só com diferença de maiúsculas/minúsculas é recusado', async () => {
    await expect(criarCategoria('seguro')).rejects.toSatisfy(ehNomeDuplicado)
    await expect(criarCategoria('  SEGURO ')).rejects.toSatisfy(ehNomeDuplicado)
    const c = await criarCategoria('Nova')
    await expect(renomearCategoria(c.id, 'ipva')).rejects.toSatisfy(ehNomeDuplicado)
    await renomearCategoria(c.id, 'NOVA') // renomear para variante de si mesma é permitido
    expect((await listarCategorias()).find((x) => x.id === c.id)?.nome).toBe('NOVA')
  })

  it('desativar esconde da lista padrão mas mantém com incluirInativas, e a despesa antiga mantém o nome', async () => {
    const c = await criarCategoria('Temporária')
    await criarDespesa({
      data: '2025-01-10',
      odometro: null,
      categoriaId: c.id,
      descricao: 'algo',
      valor: 10,
      fornecedor: null,
      parcelas: 1,
    })
    await desativarCategoria(c.id)
    expect((await listarCategorias()).some((x) => x.id === c.id)).toBe(false)
    const todas = await listarCategorias(true)
    expect(todas.find((x) => x.id === c.id)?.ativa).toBe(false)
    const [d] = await listarDespesas()
    expect(d.categoria).toBe('Temporária')
    await reativarCategoria(c.id)
    expect((await listarCategorias()).some((x) => x.id === c.id)).toBe(true)
  })

  it('semear não ressuscita nem quebra categorias padrão renomeadas', async () => {
    const lista = await listarCategorias()
    const ipva = lista.find((c) => c.nome === 'IPVA')!
    const lavagem = lista.find((c) => c.nome === 'Lavagem')!
    await renomearCategoria(ipva.id, 'Ipva')
    await renomearCategoria(lavagem.id, 'Lava-jato')
    await semear()
    await semear()
    const depois = await listarCategorias()
    expect(depois).toHaveLength(lista.length)
    expect(depois.some((c) => c.nome === 'Lavagem')).toBe(false)
    expect(depois.some((c) => c.nome === 'Lava-jato')).toBe(true)
    expect(depois.some((c) => c.nome === 'Ipva')).toBe(true)
  })
})
