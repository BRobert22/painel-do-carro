import { describe, expect, it } from 'vitest'
import type { Abastecimento, Despesa } from '../domain/tipos'
import { montarAnalises } from './analises'
import { intervaloAnterior, type Periodo } from './periodo'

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

describe('comparação com o período anterior', () => {
  const doze = [ab(1, '2024-12-01', 1000, 30, 100), ab(2, '2025-06-01', 2000, 30, 600), ab(3, '2026-06-01', 3000, 30, 500)]
  const cmp = (a: Abastecimento[], d: Despesa[], p: Periodo, hoje: string) => montarAnalises(a, d, p, hoje).comparacaoCusto

  it('define o intervalo anterior de cada período', () => {
    expect(intervaloAnterior('12m', '2026-12-09')).toEqual({ inicio: '2024-12-09', fim: '2025-12-08' })
    expect(intervaloAnterior('ano', '2026-06-20')).toEqual({ inicio: '2025-01-01', fim: '2025-06-20' })
    expect(intervaloAnterior('tudo', '2026-06-20')).toBeNull()
  })

  it('12 meses: compara o custo total por km', () => {
    expect(cmp(doze, [], '12m', '2026-12-09')).toEqual({ base: 'total', veredito: { situacao: 'favoravel', sentido: 'abaixo', percentual: 17 } })
  })

  it('sem selo em "tudo" ou com histórico curto', () => {
    expect(cmp(doze, [], 'tudo', '2026-12-09')).toBeNull()
    expect(cmp(doze.slice(1), [], '12m', '2026-12-09')).toBeNull()
  })

  it('anterior sem despesas: compara só combustível', () => {
    expect(cmp(doze, [desp('2026-07-01', 500)], '12m', '2026-12-09')?.base).toBe('combustivel')
    expect(cmp(doze, [desp('2024-12-01', 50), desp('2025-07-01', 400), desp('2026-07-01', 500)], '12m', '2026-12-09'))
      .toMatchObject({ base: 'total', veredito: { situacao: 'neutro' } })
  })

  it('despesas lançadas só a partir do meio do período anterior: compara só combustível', () => {
    expect(cmp(doze, [desp('2025-07-01', 400), desp('2026-07-01', 500)], '12m', '2026-12-09')?.base).toBe('combustivel')
  })

  it('este ano: compara com o mesmo intervalo do ano passado', () => {
    const ano = [ab(1, '2024-12-15', 1000, 30, 100), ab(2, '2025-03-01', 2000, 30, 600), ab(3, '2025-09-01', 3000, 30, 900), ab(4, '2026-03-01', 4000, 30, 660)]
    expect(cmp(ano, [], 'ano', '2026-06-20')?.veredito).toEqual({ situacao: 'desfavoravel', sentido: 'acima', percentual: 10 })
  })
})

describe('vereditos de consumo, preço e etanol', () => {
  it('compara o último mês com a média do período', () => {
    const c = montarAnalises([ab(1, '2026-09-05', 1000, 30, 180), ab(2, '2026-10-05', 1360, 30, 180), ab(3, '2026-11-05', 1600, 30, 180)], [], '12m', '2026-12-09')
    expect(c.vereditoConsumo).toEqual({ situacao: 'desfavoravel', sentido: 'abaixo', percentual: 20 })
    expect(c.vereditoPreco?.situacao).toBe('neutro')
    expect(c.faixaPreco).toEqual({ min: 6, max: 6 })
  })

  it('abastecimento futuro não entra no etanol; um mês só não tem selo', () => {
    const f = montarAnalises([ab(1, '2026-11-01', 1000, 30, 180), ab(2, '2027-01-01', 1300, 30, 300)], [], '12m', '2026-12-09')
    expect(f.etanol?.precoGasolina).toBeCloseTo(6)
    expect(f.vereditoConsumo).toBeNull()
  })
})

describe('selos com etanol e gasolina', () => {
  const flex = [
    ab(1, '2026-07-01', 1000, 30, 120, 'etanol'), ab(2, '2026-08-01', 1210, 30, 120, 'etanol'),
    ab(3, '2026-09-01', 1510, 30, 180), ab(4, '2026-10-01', 1810, 30, 180),
    ab(5, '2026-11-01', 2020, 30, 120, 'etanol'), ab(6, '2026-12-01', 2230, 30, 120, 'etanol'),
  ]

  it('compara o último mês com a média do mesmo combustível', () => {
    const r = montarAnalises(flex, [], '12m', '2026-12-09')
    expect(r.vereditoConsumo?.situacao).toBe('neutro')
    expect(r.vereditoPreco?.situacao).toBe('neutro')
    expect(r.mediaConsumoComparada).toBeCloseTo(7)
  })

  it('primeiro mês de um combustível não tem com o que comparar', () => {
    const r = montarAnalises([flex[2], flex[3], ab(5, '2026-11-01', 2020, 30, 120, 'etanol'), ab(6, '2026-12-01', 2230, 30, 120, 'etanol')].slice(0, 3), [], '12m', '2026-12-09')
    expect(r.vereditoPreco).toBeNull()
    expect(r.vereditoConsumo).toBeNull()
  })

  it('mês com os dois combustíveis não tem selo', () => {
    const r = montarAnalises([...flex, ab(7, '2026-12-05', 2500, 30, 180)], [], '12m', '2026-12-09')
    expect(r.vereditoPreco).toBeNull()
    expect(r.vereditoConsumo).toBeNull()
  })
})
