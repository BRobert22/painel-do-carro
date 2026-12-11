import { describe, expect, it } from 'vitest'
import { lerDigitado, paraCampo, resolverTriade } from './numero-form'

describe('lerDigitado', () => {
  it('vírgula decimal e ponto de milhar', () => {
    expect(lerDigitado('242,65')).toBe(242.65)
    expect(lerDigitado('1.234,5')).toBe(1234.5)
  })
  it('ponto sozinho é decimal', () => {
    expect(lerDigitado('39.2')).toBe(39.2)
  })
  it('vazio é NaN', () => {
    expect(lerDigitado('  ')).toBeNaN()
  })
})

describe('paraCampo', () => {
  it('usa vírgula e respeita as casas', () => {
    expect(paraCampo(6.190476, 2, 3)).toBe('6,19')
    expect(paraCampo(39.2, 1, 3)).toBe('39,2')
  })
})

describe('resolverTriade', () => {
  const vazio = { valor: '', litros: '', preco: '' }
  it('calcula o preço por litro', () => {
    const r = resolverTriade({ ...vazio, valor: '242,65', litros: '39,2' }, 'preco')
    expect(r?.preco).toBeCloseTo(6.19, 2)
  })
  it('calcula os litros', () => {
    const r = resolverTriade({ ...vazio, valor: '200', preco: '5' }, 'litros')
    expect(r?.litros).toBe(40)
  })
  it('calcula o valor', () => {
    const r = resolverTriade({ ...vazio, litros: '40', preco: '6,25' }, 'valor')
    expect(r?.valor).toBe(250)
  })
  it('sem dois valores, null', () => {
    expect(resolverTriade({ ...vazio, valor: '10' }, 'preco')).toBeNull()
  })
})
