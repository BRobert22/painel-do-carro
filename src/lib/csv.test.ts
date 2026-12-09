import { describe, expect, it } from 'vitest'
import { gerarCsv } from './csv'

describe('gerarCsv', () => {
  it('começa com BOM e usa ; e CRLF', () => {
    const csv = gerarCsv(['a', 'b'], [['x', 'y']])
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv.slice(1)).toBe('a;b\r\nx;y\r\n')
  })

  it('número 6.99 vira 6,99', () => {
    expect(gerarCsv(['p'], [[6.99]])).toContain('\r\n6,99\r\n')
  })

  it('campo com ; e aspas é escapado', () => {
    expect(gerarCsv(['c'], [['a;"b"']])).toContain('\r\n"a;""b"""\r\n')
  })

  it('campo com quebra de linha fica entre aspas', () => {
    expect(gerarCsv(['c'], [['a\nb']])).toContain('"a\nb"')
  })

  it('null vira campo vazio', () => {
    expect(gerarCsv(['a', 'b', 'c'], [['x', null, 'z']])).toContain('\r\nx;;z\r\n')
  })

  it('texto que começa com = + - @ ganha apóstrofo; número negativo não', () => {
    const csv = gerarCsv(['c'], [['=1+1'], ['+55'], ['-x'], ['@a'], ['\tz'], [-3.5]])
    const linhas = csv.slice(1).split('\r\n')
    expect(linhas.slice(1, 5)).toEqual(["'=1+1", "'+55", "'-x", "'@a"])
    expect(linhas[5]).toBe("'\tz")
    expect(linhas[6]).toBe('-3,5')
  })
})
