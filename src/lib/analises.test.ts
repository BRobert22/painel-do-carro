import { describe, expect, it } from 'vitest'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { montarAnalises } from './analises'

const ab = (id: number, data: string, odometro: number, litros: number, valorPago: number, tipo: Abastecimento['tipo'] = 'gasolina_comum'): Abastecimento => ({
  id, data, odometro, litros, valorPago, tipo, tanqueCheio: true, precoTabela: null,
})
const desp = (data: string, valor: number): Despesa => ({
  id: 1, data, odometro: null, categoria: 'x', descricao: 'd', valor, fornecedor: null, parcelas: 1,
})

describe('montarAnalises', () => {
  it('vazio não gera NaN nem quebra', () => {
    const r = montarAnalises([], [], '12m', '2026-12-09')
    expect(r.resumo.custoPorKmCombustivel).toBeNull()
    expect(r.resumo.precoMedioPorLitro).toBeNull()
    expect(r.consumoMensal).toEqual([])
    expect(r.tabela).toEqual([])
    expect(r.porTipo).toHaveLength(4)
    expect(r.porTipo.every((t) => t.kmPorL === null)).toBe(true)
  })

  it('um único abastecimento: sem intervalos, indicadores nulos', () => {
    const r = montarAnalises([ab(1, '2026-11-01', 1000, 30, 180)], [], '12m', '2026-12-09')
    expect(r.resumo.custoPorKmCombustivel).toBeNull()
    expect(r.tabela).toHaveLength(1)
    expect(r.tabela[0].kmRodados).toBe(0)
    expect(r.tabela[0].kmPorL).toBeNull()
    expect(r.tabela[0].precoMedio).toBe(6)
  })

  it('tabela mensal com km, consumo e preço', () => {
    const abs = [
      ab(1, '2026-10-05', 1000, 30, 180),
      ab(2, '2026-11-05', 1300, 30, 186),
      ab(3, '2026-11-25', 1600, 30, 192),
    ]
    const r = montarAnalises(abs, [desp('2026-11-10', 100)], '12m', '2026-12-09')
    expect(r.tabela.map((l) => l.mes)).toEqual(['2026-10', '2026-11'])
    const nov = r.tabela[1]
    expect(nov.abastecimentos).toBe(2)
    expect(nov.litros).toBe(60)
    expect(nov.valorPago).toBe(378)
    expect(nov.precoMedio).toBeCloseTo(6.3)
    expect(nov.kmRodados).toBe(600)
    expect(nov.kmPorL).toBeCloseTo(10)
    expect(r.resumo.gastoDespesas).toBe(100)
    expect(r.precoMensal).toHaveLength(2)
    expect(r.porTipo.find((t) => t.chave === 'gasolina_comum')?.kmPorL).toBeCloseTo(10)
  })

  it('período ano exclui anos anteriores', () => {
    const abs = [ab(1, '2025-10-05', 1000, 30, 180), ab(2, '2026-02-05', 1300, 30, 186)]
    const r = montarAnalises(abs, [], 'ano', '2026-12-09')
    expect(r.tabela.map((l) => l.mes)).toEqual(['2026-02'])
    expect(r.tabela[0].kmRodados).toBe(300)
  })

  it('primeiro mês parcial: o km não inclui abastecimentos que litros e valor deixam de fora', () => {
    // 12m a partir de 2026-12-09 => inicio 2025-12-09; 2025-12-02 fica fora do período.
    const abs = [
      ab(1, '2025-11-20', 1000, 30, 180),
      ab(2, '2025-12-02', 1500, 30, 180),
      ab(3, '2025-12-20', 2000, 30, 180),
      ab(4, '2025-12-28', 2400, 30, 180),
    ]
    const r = montarAnalises(abs, [], '12m', '2026-12-09')
    const dez = r.tabela[0]
    expect(dez.mes).toBe('2025-12')
    expect(dez.abastecimentos).toBe(2)
    expect(dez.litros).toBe(60)
    expect(dez.kmRodados).toBe(900)
  })

  it('custoPorCategoria soma só as parcelas que vencem no período', () => {
    const seguro: Despesa = { ...desp('2026-01-15', 2400), categoria: 'Seguro', parcelas: 10 }
    const r = montarAnalises([], [seguro], '12m', '2026-03-20')
    expect(r.custoPorCategoria).toEqual([{ rotulo: 'Seguro', valor: 720 }])
  })

  it('no período "ano", parcelas que ainda vão vencer não entram no custo', () => {
    const seguro: Despesa = { ...desp('2026-03-15', 1000), categoria: 'Seguro', parcelas: 10 }
    const r = montarAnalises([], [seguro], 'ano', '2026-06-20')
    expect(r.resumo.gastoDespesas).toBe(400)
    expect(r.custoPorCategoria).toEqual([{ rotulo: 'Seguro', valor: 400 }])
  })
})
