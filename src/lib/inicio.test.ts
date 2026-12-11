import { describe, expect, it } from 'vitest'
import type { Abastecimento, Despesa } from '../domain/tipos'
import type { Vencimento } from '../domain/vencimentos'
import { montarInicio } from './inicio'

const ab = (id: number, data: string, odometro: number, litros: number, valorPago: number): Abastecimento => ({
  id, data, odometro, litros, valorPago, tipo: 'gasolina_comum', tanqueCheio: true, precoTabela: null,
})
const venc = (id: number, dataAlvo: string | null, pago = false): Vencimento => ({
  id, descricao: `v${id}`, categoria: 'c', dataAlvo, odometroAlvo: null, recorrente: false,
  intervaloMeses: null, intervaloKm: null, valorEstimado: null, pago,
})

describe('montarInicio', () => {
  it('vazio: tudo nulo e faltam dois tanques cheios', () => {
    const r = montarInicio([], [], [], '2026-12-09')
    expect(r).toEqual({
      ultimo: null,
      odometro: null,
      consumoMedio: null,
      media12Meses: null,
      comparacao: null,
      faltamTanquesCheios: 2,
      custoPorKm: null,
      vencimentos: [],
    })
  })

  it('usa o odômetro inicial quando não há registros', () => {
    expect(montarInicio([], [], [], '2026-12-09', 48000).odometro).toBe(48000)
  })

  it('último abastecimento, odômetro, consumo e custo por km', () => {
    const r = montarInicio(
      [ab(1, '2026-11-01', 1000, 30, 180), ab(2, '2026-12-01', 1300, 30, 190), ab(3, '2026-12-08', 1600, 30, 195)],
      [],
      [],
      '2026-12-09',
    )
    expect(r.ultimo?.id).toBe(3)
    expect(r.odometro).toBe(1600)
    expect(r.consumoMedio).toBeCloseTo(10)
    expect(r.faltamTanquesCheios).toBe(0)
    // 12 meses: (190 + 195 + 180) / 600 km
    expect(r.custoPorKm).toBeCloseTo(565 / 600)
  })

  it('compara os últimos 5 intervalos com a média de 12 meses', () => {
    // 6 intervalos: o mais antigo a 5 km/L e os 5 últimos a 10 km/L, todos dentro de 12 meses
    const regs = [
      ab(1, '2026-01-01', 0, 30, 180),
      ab(2, '2026-02-01', 150, 30, 180),
      ab(3, '2026-03-01', 450, 30, 180),
      ab(4, '2026-04-01', 750, 30, 180),
      ab(5, '2026-05-01', 1050, 30, 180),
      ab(6, '2026-06-01', 1350, 30, 180),
      ab(7, '2026-07-01', 1650, 30, 180),
    ]
    const r = montarInicio(regs, [], [], '2026-12-09')
    expect(r.consumoMedio).toBeCloseTo(10)
    expect(r.media12Meses).toBeCloseTo(1650 / 180)
    expect(r.comparacao).toEqual({ diferenca: 0.8, direcao: 'acima' })
  })

  it('no máximo 3 vencimentos abertos, mais urgentes primeiro, com texto do que falta', () => {
    const lista = [
      venc(1, '2027-12-01'), venc(2, '2026-01-01'), venc(3, '2026-12-20'),
      venc(4, '2028-01-01'), venc(5, '2029-01-01'), venc(6, '2030-01-01'), venc(7, '2020-01-01', true),
    ]
    const r = montarInicio([], [], lista, '2026-12-09')
    expect(r.vencimentos).toHaveLength(3)
    expect(r.vencimentos[0].id).toBe(2)
    expect(r.vencimentos[0].situacao).toBe('vencido')
    expect(r.vencimentos[1].id).toBe(3)
    expect(r.vencimentos[1].falta).toBe('Em 11 dias')
    expect(r.vencimentos.some((v) => v.id === 7)).toBe(false)
  })
})
