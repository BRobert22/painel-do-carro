import { describe, expect, it } from 'vitest'
import type { Abastecimento, Despesa } from './tipos'
import { calcularIntervalos } from './consumo'
import { consumoMedio, consumoPorMes, consumoPorTipo, resumoPeriodo } from './indicadores'

let seq = 0
function ab(p: Partial<Abastecimento> & Pick<Abastecimento, 'data' | 'odometro'>): Abastecimento {
  return {
    id: ++seq,
    litros: 30,
    valorPago: 180,
    tipo: 'gasolina_comum',
    tanqueCheio: true,
    precoTabela: null,
    ...p,
  }
}

const despesa300: Despesa = {
  id: 1,
  data: '2024-09-10',
  odometro: null,
  categoria: 'manutenção',
  descricao: 'revisão',
  valor: 300,
  fornecedor: null,
  parcelas: 1,
}

describe('resumoPeriodo', () => {
  it('de setembro/2024', () => {
    const abs = [
      ab({ data: '2024-08-16', odometro: 55270 }),
      ab({ data: '2024-09-02', odometro: 55675, valorPago: 216.83, litros: 35.811 }),
      ab({ data: '2024-09-17', odometro: 56037, valorPago: 188.84, litros: 31.299 }),
    ]
    const r = resumoPeriodo(abs, [despesa300], '2024-09-01', '2024-09-30')
    expect(r.kmRodados).toBe(767)
    expect(r.gastoCombustivel).toBeCloseTo(405.67, 2)
    expect(r.gastoDespesas).toBe(300)
    expect(r.litros).toBeCloseTo(67.11, 3)
    expect(r.precoMedioPorLitro).toBeCloseTo(405.67 / 67.11, 4)
    expect(r.custoPorKmCombustivel).toBeCloseTo(0.529, 3)
    expect(r.custoTotalUso).toBeCloseTo(0.92, 3)
  })

  it('período sem abastecimento', () => {
    const r = resumoPeriodo([ab({ data: '2024-08-16', odometro: 55270 })], [], '2024-09-01', '2024-09-30')
    expect(r).toEqual({
      kmRodados: 0,
      litros: 0,
      gastoCombustivel: 0,
      gastoDespesas: 0,
      precoMedioPorLitro: null,
      custoPorKmCombustivel: null,
      custoTotalUso: null,
    })
  })

  it('um só abastecimento no período e nenhum antes', () => {
    const r = resumoPeriodo([ab({ data: '2024-09-02', odometro: 55675 })], [despesa300], '2024-09-01', '2024-09-30')
    expect(r.kmRodados).toBe(0)
    expect(r.custoPorKmCombustivel).toBeNull()
    expect(r.custoTotalUso).toBeNull()
    expect(r.precoMedioPorLitro).toBeCloseTo(6, 5)
  })
})

describe('agregações de consumo', () => {
  const abs = [
    ab({ data: '2024-01-05', odometro: 1100 }),
    ab({ data: '2024-01-20', odometro: 1300, litros: 30 }),
    ab({ data: '2024-02-10', odometro: 1500, litros: 20 }),
    ab({ data: '2024-02-25', odometro: 1900, litros: 40, tipo: 'etanol' }),
  ]
  const intervalos = calcularIntervalos(abs)

  it('consumoPorMes agrupa pelo mês do fim e pondera por litros', () => {
    const r = consumoPorMes(intervalos)
    expect(r).toHaveLength(2)
    expect(r[0].mes).toBe('2024-01')
    expect(r[0].kmPorL).toBeCloseTo(200 / 30, 5)
    expect(r[1].mes).toBe('2024-02')
    expect(r[1].kmPorL).toBeCloseTo(600 / 60, 5)
  })

  it('consumoPorTipo separa puros de misto e devolve as quatro chaves mesmo vazio', () => {
    const vazio = consumoPorTipo([])
    expect(Object.keys(vazio).sort()).toEqual(['etanol', 'gasolina_aditivada', 'gasolina_comum', 'misto'])
    expect(vazio.etanol).toEqual({ km: 0, litros: 0, kmPorL: null })
    const r = consumoPorTipo(intervalos)
    expect(r.gasolina_comum).toEqual({ km: 400, litros: 50, kmPorL: 8 })
    expect(r.misto).toEqual({ km: 400, litros: 40, kmPorL: 10 })
    expect(r.etanol.kmPorL).toBeNull()
  })

  it('consumoMedio dos últimos 2 de 3 intervalos', () => {
    expect(intervalos).toHaveLength(3)
    const x = consumoMedio(intervalos, 2)
    expect(x).toBeCloseTo(600 / 60, 5)
    expect(consumoMedio(intervalos, 3)).toBeCloseTo(800 / 90, 5)
    expect(consumoMedio([], 5)).toBeNull()
  })

  it('consumoMedio com ultimos 0 ou negativo devolve null', () => {
    expect(consumoMedio(intervalos, 0)).toBeNull()
    expect(consumoMedio(intervalos, -2)).toBeNull()
  })

  it('consumoPorMes descarta o mês cuja soma de litros é zero', () => {
    const base = intervalos[0]
    const zero = { ...base, fim: { ...base.fim, data: '2023-01-15' }, km: 100, litros: 0 }
    const r = consumoPorMes([zero, ...intervalos])
    expect(r.some((m) => m.mes === '2023-01')).toBe(false)
    expect(r).toHaveLength(consumoPorMes(intervalos).length)
  })

describe('resumoPeriodo com despesa parcelada', () => {
  const seguro: Despesa = { ...despesa300, id: 9, data: '2026-01-15', valor: 2400, parcelas: 10, categoria: 'Seguro' }
  const abs = [
    ab({ data: '2026-01-02', odometro: 1000 }),
    ab({ data: '2026-02-02', odometro: 1500 }),
  ]
  it('fevereiro conta só a parcela de fevereiro', () => {
    expect(resumoPeriodo(abs, [seguro], '2026-02-01', '2026-02-28').gastoDespesas).toBe(240)
  })
  it('o ano todo conta o total das parcelas vencidas no período', () => {
    expect(resumoPeriodo(abs, [seguro], '2026-01-01', '2026-10-31').gastoDespesas).toBe(2400)
    expect(resumoPeriodo(abs, [seguro], '2026-01-01', '2026-03-31').gastoDespesas).toBe(720)
  })
  it('despesa à vista continua igual', () => {
    expect(resumoPeriodo(abs, [despesa300], '2024-09-01', '2024-09-30').gastoDespesas).toBe(300)
  })
})
})
