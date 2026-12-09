import { describe, expect, it } from 'vitest'
import { resolverUrlDeTeste } from './guarda-teste'

describe('guarda do banco de teste', () => {
  it('lança quando DATABASE_URL_TEST não está definida', () => {
    expect(() => resolverUrlDeTeste(undefined)).toThrow(/DATABASE_URL_TEST não definida/)
    expect(() => resolverUrlDeTeste('')).toThrow(/não definida/)
  })
  it('lança quando o banco não termina em _test', () => {
    expect(() => resolverUrlDeTeste('postgres://u:p@localhost:5432/gasolina')).toThrow(/_test/)
  })
  it('aceita banco terminado em _test', () => {
    const u = 'postgres://u:p@localhost:5432/gasolina_test'
    expect(resolverUrlDeTeste(u)).toBe(u)
  })
})
