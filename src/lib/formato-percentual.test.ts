import { describe, expect, it } from 'vitest'
import { formatarPercentual, partesPorKm, rotuloOutras } from './formato'

describe('formatarPercentual', () => {
  it('arredonda e nunca mostra 0% para uma parte que existe', () => {
    expect(formatarPercentual(6880.33, 13917.12)).toBe('49%')
    expect(formatarPercentual(10, 5000)).toBe('<1%')
    expect(formatarPercentual(0, 0)).toBe('0%')
  })
})

describe('rotuloOutras', () => {
  it('concorda em número', () => {
    expect(rotuloOutras(1)).toBe('Outra categoria')
    expect(rotuloOutras(4)).toBe('Outras 4 categorias')
  })
})

describe('partesPorKm', () => {
  it('as duas partes arredondadas somam o total arredondado', () => {
    // 6880,33 e 7036,79 em 13086 km: 0,526 + 0,538 = 1,063
    expect(partesPorKm(13917.12 / 13086, 6880.33 / 13086)).toEqual({ combustivel: 0.53, despesas: 0.53 })
  })
})
