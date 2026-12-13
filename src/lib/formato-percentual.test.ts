import { describe, expect, it } from 'vitest'
import { formatarPercentual, rotuloOutras } from './formato'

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
