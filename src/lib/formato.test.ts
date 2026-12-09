import { describe, expect, it } from 'vitest'
import {
  formatarData,
  formatarKmPorL,
  formatarLitros,
  formatarMes,
  formatarMoeda,
  hojeSaoPaulo,
} from './formato'

describe('formato pt-BR', () => {
  it('moeda', () => {
    expect(formatarMoeda(216.83)).toBe('R$ 216,83')
    expect(formatarMoeda(1234.5)).toBe('R$ 1.234,50')
  })
  it('data', () => {
    expect(formatarData('2024-08-02')).toBe('02/08/2024')
  })
  it('litros e km/L', () => {
    expect(formatarLitros(33.2)).toBe('33,200')
    expect(formatarKmPorL(12.345)).toMatch(/^12,3[45]$/)
  })
  it('hoje em São Paulo é YYYY-MM-DD', () => {
    expect(hojeSaoPaulo()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it('mês', () => {
    expect(formatarMes('2026-03')).toBe('03/2026')
  })
})
