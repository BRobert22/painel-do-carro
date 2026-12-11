import { describe, expect, it } from 'vitest'
import { calcularParcelas, expandirParcelas } from './parcelas'
import type { Despesa } from './tipos'

const despesa = (o: Partial<Despesa> = {}): Despesa => ({
  id: 7,
  data: '2026-01-15',
  odometro: null,
  categoria: 'Seguro',
  descricao: 'Seguro anual',
  valor: 2400,
  fornecedor: null,
  parcelas: 1,
  ...o,
})

describe('calcularParcelas', () => {
  it('2.400 em 10x desde 15/01 gera 10 parcelas de 240 mês a mês', () => {
    const p = calcularParcelas({ data: '2026-01-15', valor: 2400, parcelas: 10 })
    expect(p).toHaveLength(10)
    expect(p.every((x) => x.valor === 240)).toBe(true)
    expect(p[0].data).toBe('2026-01-15')
    expect(p[9].data).toBe('2026-10-15')
    expect(p.map((x) => x.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(p.every((x) => x.total === 10)).toBe(true)
  })

  it('a sobra de centavos vai para a primeira parcela e a soma fecha o total', () => {
    const p = calcularParcelas({ data: '2026-01-15', valor: 100, parcelas: 3 })
    expect(p.map((x) => x.valor)).toEqual([33.34, 33.33, 33.33])
    expect(p.reduce((t, x) => Math.round((t + x.valor) * 100) / 100, 0)).toBe(100)
  })

  it('dia 31 cai no último dia do mês curto e volta ao 31 quando o mês permite', () => {
    const p = calcularParcelas({ data: '2026-01-31', valor: 300, parcelas: 3 })
    expect(p.map((x) => x.data)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])
  })

  it('fevereiro de ano bissexto fica no dia 29', () => {
    const p = calcularParcelas({ data: '2028-01-31', valor: 200, parcelas: 2 })
    expect(p[1].data).toBe('2028-02-29')
  })

  it('1 parcela devolve o valor e a data originais', () => {
    expect(calcularParcelas({ data: '2026-03-02', valor: 289.9, parcelas: 1 })).toEqual([
      { numero: 1, total: 1, data: '2026-03-02', valor: 289.9 },
    ])
  })
})

describe('expandirParcelas', () => {
  it('cada parcela vira uma despesa com o mesmo id e categoria e parcelas 1', () => {
    const r = expandirParcelas([despesa({ parcelas: 4, valor: 400 })])
    expect(r).toHaveLength(4)
    expect(r.every((d) => d.id === 7 && d.categoria === 'Seguro' && d.parcelas === 1)).toBe(true)
    expect(r.map((d) => d.data)).toEqual(['2026-01-15', '2026-02-15', '2026-03-15', '2026-04-15'])
    expect(r.every((d) => d.valor === 100)).toBe(true)
  })

  it('despesa à vista passa igual', () => {
    const d = despesa()
    expect(expandirParcelas([d])).toEqual([d])
  })
})
