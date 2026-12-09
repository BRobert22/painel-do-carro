import { describe, expect, it } from 'vitest'
import { intervaloDoPeriodo, lerPeriodo } from './periodo'

describe('lerPeriodo', () => {
  it('aceita valores válidos', () => {
    expect(lerPeriodo('12m')).toBe('12m')
    expect(lerPeriodo('ano')).toBe('ano')
    expect(lerPeriodo('tudo')).toBe('tudo')
  })
  it('inválido, vazio ou lista cai em 12m', () => {
    expect(lerPeriodo(undefined)).toBe('12m')
    expect(lerPeriodo('xyz')).toBe('12m')
    expect(lerPeriodo(['ano', 'tudo'])).toBe('12m')
  })
})

describe('intervaloDoPeriodo', () => {
  it('12m volta 12 meses a partir de hoje', () => {
    expect(intervaloDoPeriodo('12m', '2026-12-09')).toEqual({ inicio: '2025-12-09', fim: '2026-12-09' })
  })
  it('12m em 29/02 limita ao último dia do mês', () => {
    expect(intervaloDoPeriodo('12m', '2028-02-29')).toEqual({ inicio: '2027-02-28', fim: '2028-02-29' })
  })
  it('ano é o ano civil corrente', () => {
    expect(intervaloDoPeriodo('ano', '2026-12-09')).toEqual({ inicio: '2026-01-01', fim: '2026-12-31' })
  })
  it('tudo cobre qualquer data', () => {
    const { inicio, fim } = intervaloDoPeriodo('tudo', '2026-12-09')
    expect('1999-01-01' >= inicio && '2999-01-01' <= fim).toBe(true)
  })
})
