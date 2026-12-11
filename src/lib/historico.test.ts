import { describe, expect, it } from 'vitest'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { lerFiltro, montarHistorico } from './historico'

const ab = (id: number, data: string, odometro: number, litros: number, valorPago: number, tanqueCheio = true): Abastecimento => ({
  id, data, odometro, litros, valorPago, tipo: 'gasolina_comum', tanqueCheio, precoTabela: null,
})
const desp = (id: number, data: string, valor: number): Despesa => ({
  id, data, odometro: null, categoria: 'Manutenção', descricao: `d${id}`, valor, fornecedor: null, parcelas: 1,
})

describe('montarHistorico', () => {
  const abs = [ab(1, '2026-10-05', 1000, 30, 180), ab(2, '2026-11-05', 1300, 30, 190), ab(3, '2026-11-20', 1400, 10, 65, false)]
  const ds = [desp(1, '2026-11-10', 100)]

  it('mais recente primeiro, agrupado por mês com total', () => {
    const r = montarHistorico(abs, ds)
    expect(r.map((m) => m.mes)).toEqual(['2026-11', '2026-10'])
    expect(r[0].registros.map((x) => `${x.tipo}-${x.id}`)).toEqual(['abastecimento-3', 'despesa-1', 'abastecimento-2'])
    expect(r[0].total).toBe(355)
  })

  it('km/L no tanque cheio que fecha o intervalo; parcial sem km/L', () => {
    const regs = montarHistorico(abs, []).flatMap((m) => m.registros)
    const cheio = regs.find((x) => x.id === 2)
    const parcial = regs.find((x) => x.id === 3)
    expect(cheio?.tipo === 'abastecimento' && cheio.kmPorL).toBeCloseTo(10)
    expect(parcial?.tipo === 'abastecimento' && parcial.parcial).toBe(true)
    expect(parcial?.tipo === 'abastecimento' && parcial.kmPorL).toBeNull()
  })

  it('filtra por tipo', () => {
    expect(montarHistorico(abs, ds, 'despesas').flatMap((m) => m.registros)).toHaveLength(1)
    expect(montarHistorico(abs, ds, 'abastecimentos').flatMap((m) => m.registros)).toHaveLength(3)
  })
})

describe('lerFiltro', () => {
  it('inválido cai em tudo', () => {
    expect(lerFiltro('despesas')).toBe('despesas')
    expect(lerFiltro('x')).toBe('tudo')
    expect(lerFiltro(undefined)).toBe('tudo')
  })

  it('despesa parcelada: uma linha só com o total e parcelas; o mês lista o total lançado, como as linhas', () => {
    const seguro: Despesa = { ...desp(5, '2026-10-12', 1000), parcelas: 3 }
    const r = montarHistorico([], [seguro])
    expect(r).toHaveLength(1)
    const reg = r[0].registros[0]
    expect(reg.tipo === 'despesa' && reg.parcelas).toBe(3)
    expect(reg.total).toBe(1000)
    expect(r[0].total).toBe(1000)
  })
})
