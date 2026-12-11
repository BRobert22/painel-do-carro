import { describe, expect, it } from 'vitest'
import { decidirPeca } from './peca-form'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}

describe('decidirPeca', () => {
  it('vida útil vazia vira null e o nome é aparado', () => {
    const d = decidirPeca(fd({ nome: '  Palhetas ' }))
    expect(d.gravar).toEqual({ id: null, nome: 'Palhetas', vidaUtilKm: null, vidaUtilMeses: null })
  })
  it('lê vida útil e id de edição', () => {
    const d = decidirPeca(fd({ id: '2', nome: 'Pneus', vidaUtilKm: '40000', vidaUtilMeses: '60' }))
    expect(d.gravar).toEqual({ id: 2, nome: 'Pneus', vidaUtilKm: 40000, vidaUtilMeses: 60 })
  })
  it('recusa nome vazio', () => {
    const d = decidirPeca(fd({ nome: '   ' }))
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Informe o nome da peça.')
  })
  it.each([['0'], ['-1'], ['2,5'], ['abc']])('recusa vida útil em km %s', (vidaUtilKm) => {
    const d = decidirPeca(fd({ nome: 'X', vidaUtilKm }))
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Vida útil em km: informe um número inteiro maior que zero.')
  })
  it('recusa vida útil em meses inválida', () => {
    const d = decidirPeca(fd({ nome: 'X', vidaUtilMeses: '0' }))
    expect(d.estado.erros).toContain('Vida útil em meses: informe um número inteiro maior que zero.')
  })
})
