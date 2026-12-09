import { describe, expect, it } from 'vitest'
import { calcularIntervalos } from './consumo'
import type { Abastecimento } from './tipos'

function ab(parcial: Partial<Abastecimento>): Abastecimento {
  return {
    id: 0,
    data: '2024-01-01',
    odometro: 0,
    litros: 0,
    valorPago: 0,
    tipo: 'gasolina_comum',
    tanqueCheio: true,
    precoTabela: null,
    ...parcial,
  }
}

describe('calcularIntervalos', () => {
  it('dois tanques cheios: km/L = km ÷ litros do segundo', () => {
    const r = calcularIntervalos([
      ab({ data: '2024-08-02', odometro: 54920, litros: 33.2 }),
      ab({ data: '2024-08-16', odometro: 55270, litros: 29.8 }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].km).toBe(350)
    expect(r[0].litros).toBe(29.8)
    expect(r[0].kmPorL).toBeCloseTo(11.745, 3)
    expect(r[0].classificacao).toBe('puro')
    expect(r[0].tipo).toBe('gasolina_comum')
  })

  it('parcial entre dois cheios soma os litros', () => {
    const r = calcularIntervalos([
      ab({ data: '2024-01-01', odometro: 1000, litros: 30 }),
      ab({ data: '2024-01-05', odometro: 1200, litros: 10, tanqueCheio: false }),
      ab({ data: '2024-01-10', odometro: 1500, litros: 30 }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].km).toBe(500)
    expect(r[0].litros).toBe(40)
    expect(r[0].kmPorL).toBe(12.5)
  })

  it('troca de tipo entre cheios gera intervalo misto', () => {
    const r = calcularIntervalos([
      ab({ data: '2024-01-01', odometro: 1000, litros: 30, tipo: 'etanol' }),
      ab({ data: '2024-01-10', odometro: 1300, litros: 30, tipo: 'gasolina_comum' }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].classificacao).toBe('misto')
    expect(r[0].tipo).toBeNull()
  })

  it('parcial de outro tipo no meio torna o intervalo misto', () => {
    const r = calcularIntervalos([
      ab({ data: '2024-01-01', odometro: 1000, litros: 30 }),
      ab({ data: '2024-01-05', odometro: 1200, litros: 10, tanqueCheio: false, tipo: 'etanol' }),
      ab({ data: '2024-01-10', odometro: 1500, litros: 30 }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].classificacao).toBe('misto')
    expect(r[0].tipo).toBeNull()
  })

  it('ignora o que vem antes do primeiro tanque cheio', () => {
    const r = calcularIntervalos([
      ab({ data: '2024-01-01', odometro: 500, litros: 10, tanqueCheio: false }),
      ab({ data: '2024-01-05', odometro: 1000, litros: 30 }),
      ab({ data: '2024-01-10', odometro: 1400, litros: 32 }),
    ])
    expect(r).toHaveLength(1)
    expect(r[0].km).toBe(400)
    expect(r[0].litros).toBe(32)
  })

  it('lista vazia, um só abastecimento ou nenhum cheio → []', () => {
    expect(calcularIntervalos([])).toEqual([])
    expect(calcularIntervalos([ab({ odometro: 1000, litros: 30 })])).toEqual([])
    expect(
      calcularIntervalos([
        ab({ data: '2024-01-01', odometro: 1000, litros: 30, tanqueCheio: false }),
        ab({ data: '2024-01-02', odometro: 1200, litros: 30, tanqueCheio: false }),
      ]),
    ).toEqual([])
  })

  it('mesma data ordena por odômetro', () => {
    const a = ab({ data: '2024-11-10', odometro: 1000, litros: 30 })
    const b = ab({ data: '2024-11-16', odometro: 1200, litros: 10, tanqueCheio: false })
    const c = ab({ data: '2024-11-16', odometro: 1400, litros: 30 })
    const certo = calcularIntervalos([a, b, c])
    const invertido = calcularIntervalos([a, c, b])
    expect(invertido).toEqual(certo)
    expect(certo[0].litros).toBe(40)
  })
})
