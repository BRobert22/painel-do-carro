import { describe, expect, it } from 'vitest'
import { pontosLinha } from './grafico'

describe('pontosLinha', () => {
  it('espalha os valores na largura, o maior no alto', () => {
    expect(pontosLinha([4, 6], 300, 40, 3)).toBe('3,37 297,3')
  })
  it('preço igual em todos os meses fica no meio, sem NaN', () => {
    expect(pontosLinha([5, 5], 300, 40, 3)).toBe('3,20 297,20')
  })
})
