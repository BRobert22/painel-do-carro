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

describe('filtro de manutenção', () => {
  const abs = [ab(1, '2026-11-05', 1300, 30, 190)]
  const ds: Despesa[] = [
    desp(1, '2026-11-10', 100),
    { ...desp(2, '2026-11-12', 80), categoria: 'Lavagem' },
    { ...desp(3, '2026-11-15', 300), categoria: 'Outros' },
  ]
  const trocas = [
    { id: 7, data: '2026-11-15', odometro: 1350, peca: 'Pastilhas', despesaId: 3 },
    { id: 8, data: '2026-11-18', odometro: 1380, peca: 'Filtro de ar', despesaId: null },
  ]

  it('inclui despesas de Manutenção, as geradas por troca e as trocas sem valor', () => {
    const regs = montarHistorico(abs, ds, 'manutencao', trocas).flatMap((m) => m.registros)
    expect(regs.map((r) => `${r.tipo}-${r.id}`)).toEqual(['troca-8', 'despesa-3', 'despesa-1'])
    const gerada = regs.find((r) => r.tipo === 'despesa' && r.id === 3)
    expect(gerada?.tipo === 'despesa' && gerada.peca).toBe('Pastilhas')
  })

  it('troca sem valor aparece em Tudo, mas não em Despesas nem Abastecimentos', () => {
    const ids = (f: 'tudo' | 'despesas' | 'abastecimentos') =>
      montarHistorico(abs, ds, f, trocas).flatMap((m) => m.registros).map((r) => r.tipo)
    expect(ids('tudo')).toContain('troca')
    expect(ids('despesas')).not.toContain('troca')
    expect(ids('abastecimentos')).not.toContain('troca')
  })

  it('lerFiltro aceita manutencao', () => {
    expect(lerFiltro('manutencao')).toBe('manutencao')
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
