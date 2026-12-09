import { describe, expect, it } from 'vitest'
import { mapearLinha, type LinhaPlanilha } from './mapear-linha'

const base: LinhaPlanilha = {
  data: new Date('2024-08-02T00:00:00Z'),
  odometro: 54920,
  litros: 33.2,
  precoCheio: 6.29,
  valorTotal: 208.83,
  cashback: 0,
}

describe('mapearLinha', () => {
  it('primeira linha', () => {
    expect(mapearLinha(base)).toEqual({
      data: '2024-08-02',
      odometro: 54920,
      litros: 33.2,
      valorPago: 208.83,
      precoTabela: 6.29,
      tipo: 'gasolina_comum',
      tanqueCheio: true,
    })
  })

  it('cashback abate o valor pago', () => {
    expect(mapearLinha({ ...base, valorTotal: 228.83, cashback: 12 }).valorPago).toBe(216.83)
  })

  it('cashback null conta como zero', () => {
    expect(mapearLinha({ ...base, cashback: null }).valorPago).toBe(208.83)
  })

  it('valor inteiro abaixo de 200 é parcial', () => {
    expect(
      mapearLinha({ ...base, data: new Date('2025-06-01T00:00:00Z'), valorTotal: 80 }).tanqueCheio,
    ).toBe(false)
    expect(
      mapearLinha({ ...base, data: new Date('2026-12-06T00:00:00Z'), valorTotal: 50 }).tanqueCheio,
    ).toBe(false)
  })

  it('R$ 200,00 exatos continua tanque cheio', () => {
    expect(mapearLinha({ ...base, valorTotal: 200 }).tanqueCheio).toBe(true)
  })

  it('data à meia-noite UTC não desloca o dia', () => {
    expect(mapearLinha({ ...base, data: new Date('2024-08-02T00:00:00Z') }).data).toBe('2024-08-02')
  })
})
