import { describe, expect, it } from 'vitest'
import { decidirTroca } from './troca-form'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const base = { pecaId: '3', data: '2025-03-15', odometro: '45000' }

describe('decidirTroca', () => {
  it('grava troca válida com opcionais vazios como null', () => {
    const d = decidirTroca(fd(base), [3])
    expect(d.gravar).toEqual({ pecaId: 3, data: '2025-03-15', odometro: 45000, observacao: null, valor: null })
    expect(d.agendar).toBe(false)
    expect(d.editandoId).toBeNull()
  })
  it('lê valor com vírgula, observação, id de edição e agendar', () => {
    const d = decidirTroca(fd({ ...base, valor: '289,90', observacao: ' Dianteiros ', id: '4', agendar: 'on' }), [3])
    expect(d.gravar).toMatchObject({ valor: 289.9, observacao: 'Dianteiros' })
    expect(d.editandoId).toBe(4)
    expect(d.agendar).toBe(true)
  })
  it('aceita data passada, sem comparar o km com outros lançamentos', () => {
    expect(decidirTroca(fd({ ...base, data: '2019-01-01', odometro: '10' }), [3]).gravar).not.toBeNull()
  })
  it('recusa peça fora da lista', () => {
    const d = decidirTroca(fd({ ...base, pecaId: '9' }), [3])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Escolha uma peça.')
  })
  it('recusa data impossível', () => {
    const d = decidirTroca(fd({ ...base, data: '2024-02-31' }), [3])
    expect(d.estado.erros).toContain('Informe uma data válida.')
  })
  it.each([[''], ['abc'], ['-5'], ['10,5']])('recusa km %s', (odometro) => {
    const d = decidirTroca(fd({ ...base, odometro }), [3])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Informe o km da troca (número inteiro).')
  })
  it.each([['0'], ['-5'], ['abc']])('recusa valor %s', (valor) => {
    const d = decidirTroca(fd({ ...base, valor }), [3])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('O valor deve ser maior que zero.')
  })
  it('devolve os valores digitados quando recusa', () => {
    const d = decidirTroca(fd({ ...base, odometro: '' }), [3])
    expect(d.estado.valores?.data).toBe('2025-03-15')
  })
})
