import { describe, expect, it } from 'vitest'
import { decidirDespesa } from './despesa-form'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const base = { data: '2025-03-15', categoriaId: '2', descricao: 'Troca de óleo', valor: '289,90' }

describe('decidirDespesa', () => {
  it('grava despesa válida com opcionais vazios como null', () => {
    const d = decidirDespesa(fd(base), [1, 2])
    expect(d.gravar).toEqual({
      data: '2025-03-15', odometro: null, categoriaId: 2, descricao: 'Troca de óleo', valor: 289.9, fornecedor: null, parcelas: 1,
    })
    expect(d.estado.ok).toBe(true)
  })
  it('lê odômetro, fornecedor e id de edição', () => {
    const d = decidirDespesa(fd({ ...base, odometro: '1500', fornecedor: ' Oficina ', id: '7' }), [2])
    expect(d.gravar?.odometro).toBe(1500)
    expect(d.gravar?.fornecedor).toBe('Oficina')
    expect(d.editandoId).toBe(7)
  })
  it.each([['0'], ['-5'], [''], ['abc']])('recusa valor %s', (valor) => {
    const d = decidirDespesa(fd({ ...base, valor }), [2])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('O valor deve ser maior que zero.')
  })
  it('recusa descrição vazia ou só espaços', () => {
    expect(decidirDespesa(fd({ ...base, descricao: '   ' }), [2]).gravar).toBeNull()
  })
  it('recusa data impossível', () => {
    const d = decidirDespesa(fd({ ...base, data: '2024-02-31' }), [2])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Informe uma data válida.')
  })
  it('recusa categoria fora das válidas (ex. inativa)', () => {
    expect(decidirDespesa(fd({ ...base, categoriaId: '9' }), [1, 2]).gravar).toBeNull()
  })
  it('recusa odômetro inválido', () => {
    expect(decidirDespesa(fd({ ...base, odometro: '12,5' }), [2]).gravar).toBeNull()
    expect(decidirDespesa(fd({ ...base, odometro: '-1' }), [2]).gravar).toBeNull()
  })
  it('devolve os valores digitados quando recusa', () => {
    const d = decidirDespesa(fd({ ...base, valor: '0', fornecedor: 'X' }), [2])
    expect(d.estado.valores).toMatchObject({ descricao: 'Troca de óleo', valor: '0', fornecedor: 'X' })
  })
  it('parcelas vazio vira 1 e "10" vira 10', () => {
    expect(decidirDespesa(fd({ ...base, parcelas: '' }), [2]).gravar?.parcelas).toBe(1)
    expect(decidirDespesa(fd({ ...base, parcelas: '10' }), [2]).gravar?.parcelas).toBe(10)
  })
  it.each([['0'], ['61'], ['2,5'], ['abc'], ['-1']])('recusa parcelas %s', (parcelas) => {
    const d = decidirDespesa(fd({ ...base, parcelas }), [2])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Parcelas: informe um número inteiro de 1 a 60.')
  })
  it('recusa parcela menor que 1 centavo', () => {
    const d = decidirDespesa(fd({ ...base, valor: '0,05', parcelas: '10' }), [2])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Cada parcela precisa ser de pelo menos R$ 0,01.')
  })
})
