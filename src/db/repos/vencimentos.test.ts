import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { db, sql } from '../client'
import { aplicarMigracoes } from '../migrate'
import { peca } from '../schema'
import { semear } from '../seed'
import { listarDespesas } from './despesas'
import {
  concluirVencimentosAbertos,
  criarVencimento,
  excluirVencimento,
  listarVencimentosAbertos,
  marcarComoPago,
  VencimentoIndisponivelError,
} from './vencimentos'

const oleo = {
  descricao: 'Troca de óleo',
  categoria: 'Manutenção',
  dataAlvo: '2026-12-01',
  odometroAlvo: 76_000,
  recorrente: true,
  intervaloMeses: 12,
  intervaloKm: 10_000,
  valorEstimado: 350,
}

beforeAll(async () => {
  await aplicarMigracoes()
})

beforeEach(async () => {
  await sql`TRUNCATE abastecimento, despesa, vencimento, troca, peca, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
})

afterAll(async () => {
  await sql.end()
})

describe('repositório de vencimentos', () => {
  it('criar resolve a categoria pelo nome sem diferenciar maiúsculas', async () => {
    const v = await criarVencimento({ ...oleo, categoria: 'manutenção' })
    expect(v.categoria).toBe('Manutenção')
    expect(v.pago).toBe(false)
    expect(v.valorEstimado).toBe(350)
  })

  it('criar com categoria inexistente lança', async () => {
    await expect(criarVencimento({ ...oleo, categoria: 'Inexistente' })).rejects.toThrow()
  })

  it('marcarComoPago de vencimento recorrente cria a despesa, marca pago e insere o próximo', async () => {
    const v = await criarVencimento(oleo)
    await marcarComoPago(v.id, { data: '2026-12-08', odometro: 76_633, valor: 380 })

    const despesas = await listarDespesas()
    expect(despesas).toHaveLength(1)
    expect(despesas[0]).toMatchObject({
      valor: 380,
      categoria: 'Manutenção',
      descricao: 'Troca de óleo',
      fornecedor: null,
      parcelas: 1,
      data: '2026-12-08',
      odometro: 76_633,
    })

    const abertos = await listarVencimentosAbertos()
    expect(abertos).toHaveLength(1)
    expect(abertos[0].id).not.toBe(v.id)
    expect(abertos[0].dataAlvo).toBe('2027-12-08')
    expect(abertos[0].odometroAlvo).toBe(86_633)
    expect(abertos[0].pago).toBe(false)

    const [orig] = await sql`SELECT pago FROM vencimento WHERE id = ${v.id}`
    expect(orig.pago).toBe(true)
  })

  it('marcarComoPago de vencimento único não cria próximo', async () => {
    const v = await criarVencimento({
      ...oleo,
      recorrente: false,
      intervaloMeses: null,
      intervaloKm: null,
    })
    await marcarComoPago(v.id, { data: '2026-12-08', odometro: 76_633, valor: 380 })
    expect(await listarVencimentosAbertos()).toEqual([])
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM vencimento`
    expect(n).toBe(1)
    expect(await listarDespesas()).toHaveLength(1)
  })

  it('falha ao criar o próximo desfaz a despesa', async () => {
    // 2.000.000.000 + 2.000.000.000 estoura o integer do odometro_alvo no insert do próximo
    const v = await criarVencimento({ ...oleo, odometroAlvo: 1, intervaloKm: 2_000_000_000 })
    await expect(
      marcarComoPago(v.id, { data: '2026-12-08', odometro: 2_000_000_000, valor: 380 }),
    ).rejects.toThrow()

    expect(await listarDespesas()).toEqual([])
    const linhas = await sql`SELECT id, pago FROM vencimento`
    expect(linhas).toHaveLength(1)
    expect(linhas[0].pago).toBe(false)
  })

  it('marcarComoPago recusa vencimento já pago ou inexistente', async () => {
    const v = await criarVencimento({ ...oleo, recorrente: false, intervaloMeses: null, intervaloKm: null })
    await marcarComoPago(v.id, { data: '2026-12-08', odometro: 1, valor: 1 })
    await expect(marcarComoPago(v.id, { data: '2026-12-08', odometro: 1, valor: 1 })).rejects.toBeInstanceOf(VencimentoIndisponivelError)
    await expect(marcarComoPago(99999, { data: '2026-12-08', odometro: 1, valor: 1 })).rejects.toBeInstanceOf(VencimentoIndisponivelError)
    expect(await listarDespesas()).toHaveLength(1)
  })

  it('listarVencimentosAbertos ignora os pagos', async () => {
    const a = await criarVencimento({ ...oleo, recorrente: false, intervaloMeses: null, intervaloKm: null })
    const b = await criarVencimento({ ...oleo, descricao: 'IPVA', recorrente: false, intervaloMeses: null, intervaloKm: null })
    await marcarComoPago(a.id, { data: '2026-12-08', odometro: 1, valor: 1 })
    const abertos = await listarVencimentosAbertos()
    expect(abertos.map((x) => x.id)).toEqual([b.id])
  })

  it('excluir remove o vencimento', async () => {
    const v = await criarVencimento(oleo)
    await excluirVencimento(v.id)
    expect(await listarVencimentosAbertos()).toEqual([])
  })

  it('concluirVencimentosAbertos acha o vencimento da peça pelo vínculo, mesmo com outra descrição', async () => {
    const [p] = await db.insert(peca).values({ nome: 'Óleo' }).returning({ id: peca.id })
    const vinculado = await criarVencimento({ ...oleo, descricao: 'Outro nome', pecaId: p.id })
    const solto = await criarVencimento({ ...oleo, descricao: 'Sem vínculo' })
    await concluirVencimentosAbertos('Troca: Óleo', p.id)
    expect((await listarVencimentosAbertos()).map((v) => v.id)).toEqual([solto.id])
    expect(vinculado.id).not.toBe(solto.id)
  })

  it('concluirVencimentosAbertos marca como pagos só os abertos com a descrição, sem criar despesa nem próximo', async () => {
    const alvo = await criarVencimento({ ...oleo, descricao: 'Troca: Óleo e filtro' })
    const outro = await criarVencimento({ ...oleo, descricao: 'Troca: Pneus' })
    await concluirVencimentosAbertos('Troca: Óleo e filtro')
    const abertos = await listarVencimentosAbertos()
    expect(abertos.map((v) => v.id)).toEqual([outro.id])
    expect(abertos.some((v) => v.id === alvo.id)).toBe(false)
    expect(await listarDespesas()).toHaveLength(0)
  })
})
