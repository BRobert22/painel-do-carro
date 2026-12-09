import { describe, expect, it } from 'vitest'
import { dataValida, lerNumero } from './entrada'

describe('dataValida', () => {
  it.each(['2024-02-29', '2025-12-31', '2024-01-01'])('aceita %s', (d) => {
    expect(dataValida(d)).toBe(true)
  })
  it.each(['2024-02-31', '2025-02-29', '2024-13-01', '2024-00-10', '2024-04-31', '24-01-01', '', '2024-1-1'])(
    'rejeita %s',
    (d) => {
      expect(dataValida(d)).toBe(false)
    },
  )
})

describe('lerNumero', () => {
  it('aceita vírgula e rejeita vazio', () => {
    expect(lerNumero('12,5')).toBe(12.5)
    expect(lerNumero('')).toBeNaN()
    expect(lerNumero(null)).toBeNaN()
    expect(lerNumero('abc')).toBeNaN()
  })
})
