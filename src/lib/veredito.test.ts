import { describe, expect, it } from 'vitest'
import { textoSelo, veredito } from './veredito'

describe('veredito', () => {
  it('trata menos de 5% como neutro', () => {
    expect(veredito(9.5, 10, 'maior')).toEqual({ situacao: 'desfavoravel', sentido: 'abaixo', percentual: 5 })
    expect(veredito(9.6, 10, 'maior')?.situacao).toBe('neutro')
  })
  it('respeita o sentido favorável e referência inválida', () => {
    expect(veredito(9, 10, 'menor')?.situacao).toBe('favoravel')
    expect(veredito(5, 0, 'menor')).toBeNull()
  })
  it('escreve o sentido no texto do selo', () => {
    expect(textoSelo(veredito(5, 6, 'menor')!, 'custo')).toBe('17% menor que antes')
    expect(textoSelo(veredito(6.6, 6, 'menor')!, 'custo')).toBe('10% maior que antes')
    expect(textoSelo(veredito(10, 10, 'menor')!, 'custo')).toBe('estável')
    expect(textoSelo(veredito(9.1, 10, 'maior')!, 'media')).toBe('9% abaixo da média')
    expect(textoSelo(veredito(11, 10, 'maior')!, 'media')).toBe('10% acima da média')
    expect(textoSelo(veredito(10, 10, 'maior')!, 'media')).toBe('na média')
  })
})
