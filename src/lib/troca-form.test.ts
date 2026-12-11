import { describe, expect, it } from 'vitest'
import { decidirTroca } from './troca-form'
import type { Estimativa } from '../domain/odometro-estimado'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const base = { pecaId: '3', data: '2025-03-15', odometro: '45000' }

describe('decidirTroca', () => {
  it('grava troca válida com opcionais vazios como null', () => {
    const d = decidirTroca(fd(base), [3])
    expect(d.gravar).toEqual({
      pecaId: 3,
      data: '2025-03-15',
      odometro: 45000,
      odometroEstimado: false,
      observacao: null,
      codigo: null,
      valor: null,
      parcelas: 1,
    })
    expect(d.novaPeca).toBeNull()
    expect(d.agendar).toBe(false)
    expect(d.editandoId).toBeNull()
  })
  it('lê valor com vírgula, observação, id de edição e agendar', () => {
    const d = decidirTroca(fd({ ...base, valor: '289,90', observacao: ' Dianteiros ', id: '4', agendar: 'on' }), [3])
    expect(d.gravar).toMatchObject({ valor: 289.9, observacao: 'Dianteiros' })
    expect(d.editandoId).toBe(4)
    expect(d.agendar).toBe(true)
  })
  it('lê o código da peça sem espaços nas pontas', () => {
    expect(decidirTroca(fd({ ...base, codigo: ' 166200Y061 ' }), [3]).gravar).toMatchObject({ codigo: '166200Y061' })
    expect(decidirTroca(fd({ ...base, codigo: 'x'.repeat(61) }), [3]).gravar).toBeNull()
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
  it.each([['abc'], ['-5'], ['10,5']])('recusa km %s', (odometro) => {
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

  it('km vazio sem como estimar é recusado, explicando por quê', () => {
    const d = decidirTroca(fd({ ...base, odometro: '' }), [3])
    expect(d.gravar).toBeNull()
    expect(d.estado.erros[0]).toMatch(/km da troca/)
    expect(d.estado.erros[0]).toMatch(/estimar/)
  })

  describe('km estimado', () => {
    const est: Estimativa = { odometro: 44_321, entre: { de: '2025-03-01', ate: '2025-04-01' } }
    const estimar = (data: string) => (data === '2025-03-15' ? est : null)

    it('km vazio usa a estimativa da data e marca como estimado', () => {
      const d = decidirTroca(fd({ ...base, odometro: '' }), [3], estimar)
      expect(d.gravar).toMatchObject({ odometro: 44_321, odometroEstimado: true })
    })
    it('estimativa devolvida intacta pelo formulário continua marcada como estimada', () => {
      const d = decidirTroca(fd({ ...base, odometro: '44321', odometroEstimado: '1' }), [3], estimar)
      expect(d.gravar).toMatchObject({ odometro: 44_321, odometroEstimado: true })
    })
    it('km editado pelo usuário deixa de ser estimado', () => {
      const d = decidirTroca(fd({ ...base, odometro: '44400', odometroEstimado: '1' }), [3], estimar)
      expect(d.gravar).toMatchObject({ odometro: 44_400, odometroEstimado: false })
    })
    it('data sem estimativa e km vazio é recusado', () => {
      const d = decidirTroca(fd({ ...base, data: '2025-06-01', odometro: '' }), [3], estimar)
      expect(d.gravar).toBeNull()
    })
  })

  describe('peça nova e parcelas', () => {
    it('sem pecaId mas com pecaNome pede para criar a peça', () => {
      const d = decidirTroca(fd({ data: '2025-03-15', odometro: '45000', pecaNome: ' Palhetas ' }), [3])
      expect(d.novaPeca).toBe('Palhetas')
      expect(d.gravar).toMatchObject({ pecaId: 0 })
      expect(d.estado.erros).toEqual([])
    })
    it('parcelas só com valor e de 1 a 60', () => {
      expect(decidirTroca(fd({ ...base, valor: '900', parcelas: '3' }), [3]).gravar).toMatchObject({ parcelas: 3 })
      expect(decidirTroca(fd({ ...base, parcelas: '3' }), [3]).estado.erros).toContain(
        'Informe o valor para parcelar.',
      )
      expect(decidirTroca(fd({ ...base, valor: '900', parcelas: '61' }), [3]).estado.erros).toContain(
        'Parcelas: informe um número inteiro de 1 a 60.',
      )
    })
  })
})
