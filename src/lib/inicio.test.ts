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
  it('vazio: tudo nulo/zero/lista vazia', () => {
    const r = montarInicio([], [], [], '2026-12-09')
    expect(r).toEqual({
      ultimo: null, consumoMedio: null, gastoCombustivelMes: 0, gastoDespesasMes: 0, vencimentos: [],
    })
  })

  it('último abastecimento, consumo e gasto do mês corrente', () => {
    const despesa: Despesa = {
      id: 1, data: '2026-12-02', odometro: null, categoria: 'x', descricao: 'd', valor: 50, fornecedor: null,
    }
    const r = montarInicio(
      [ab(1, '2026-11-01', 1000, 30, 180), ab(2, '2026-12-01', 1300, 30, 190), ab(3, '2026-12-08', 1600, 30, 195)],
      [despesa],
      [],
      '2026-12-09',
    )
    expect(r.ultimo?.id).toBe(3)
    expect(r.consumoMedio).toBeCloseTo(10)
    expect(r.gastoCombustivelMes).toBe(385)
    expect(r.gastoDespesasMes).toBe(50)
  })

  it('no máximo 5 vencimentos abertos, mais urgentes primeiro', () => {
    const lista = [
      venc(1, '2027-12-01'), venc(2, '2026-01-01'), venc(3, '2026-12-20'),
      venc(4, '2028-01-01'), venc(5, '2029-01-01'), venc(6, '2030-01-01'), venc(7, '2020-01-01', true),
    ]
    const r = montarInicio([], [], lista, '2026-12-09')
    expect(r.vencimentos).toHaveLength(5)
    expect(r.vencimentos[0].id).toBe(2)
    expect(r.vencimentos[0].situacao).toBe('vencido')
    expect(r.vencimentos[1].id).toBe(3)
    expect(r.vencimentos.some((v) => v.id === 7)).toBe(false)
  })
})
