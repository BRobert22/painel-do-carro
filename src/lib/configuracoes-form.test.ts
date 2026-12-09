import { describe, expect, it } from 'vitest'
import { decidirCategoria, decidirVeiculo } from './configuracoes-form'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}

describe('decidirVeiculo', () => {
  it('grava com opcionais vazios como null', () => {
    const r = decidirVeiculo(fd({ nome: ' Civic ' }), 2027)
    expect(r.gravar).toEqual({ nome: 'Civic', placa: null, ano: null, odometroInicial: null, capacidadeTanqueL: null })
  })
  it('lê todos os campos, placa em maiúsculas', () => {
    const r = decidirVeiculo(
      fd({ nome: 'Civic', placa: 'abc1d23', ano: '2018', odometroInicial: '50000', capacidadeTanqueL: '47,5' }),
      2027,
    )
    expect(r.gravar).toEqual({ nome: 'Civic', placa: 'ABC1D23', ano: 2018, odometroInicial: 50000, capacidadeTanqueL: 47.5 })
  })
  it('recusa nome vazio, capacidade <= 0, ano e odômetro inválidos', () => {
    expect(decidirVeiculo(fd({ nome: '' }), 2027).gravar).toBeNull()
    expect(decidirVeiculo(fd({ nome: 'X', capacidadeTanqueL: '0' }), 2027).gravar).toBeNull()
    expect(decidirVeiculo(fd({ nome: 'X', capacidadeTanqueL: 'abc' }), 2027).gravar).toBeNull()
    expect(decidirVeiculo(fd({ nome: 'X', ano: '3000' }), 2027).gravar).toBeNull()
    expect(decidirVeiculo(fd({ nome: 'X', odometroInicial: '-1' }), 2027).gravar).toBeNull()
  })
  it('devolve os valores digitados ao recusar', () => {
    const r = decidirVeiculo(fd({ nome: 'X', capacidadeTanqueL: '0', placa: 'zzz' }), 2027)
    expect(r.estado.valores).toMatchObject({ nome: 'X', placa: 'zzz', capacidadeTanqueL: '0' })
  })
})

describe('decidirCategoria', () => {
  it('aceita nome com trim e id opcional', () => {
    expect(decidirCategoria(fd({ nome: ' Peças ', id: '3' }))).toMatchObject({ nome: 'Peças', id: 3 })
  })
  it('recusa vazio e devolve o digitado', () => {
    const r = decidirCategoria(fd({ nome: '   ' }))
    expect(r.nome).toBeNull()
    expect(r.estado.erros.length).toBe(1)
  })
})
