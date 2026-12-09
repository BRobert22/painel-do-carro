import { describe, expect, it } from 'vitest'
import { decidirPagamento, decidirVencimento, ordenarPorUrgencia } from './vencimento-form'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const cats = [{ id: 2, nome: 'Seguro' }]
const base = { descricao: 'IPVA 2027', categoriaId: '2', dataAlvo: '2027-03-31' }

describe('decidirVencimento', () => {
  it('grava vencimento único com data alvo', () => {
    const d = decidirVencimento(fd(base), cats)
    expect(d.gravar).toEqual({
      descricao: 'IPVA 2027', categoria: 'Seguro', dataAlvo: '2027-03-31', odometroAlvo: null,
      recorrente: false, intervaloMeses: null, intervaloKm: null, valorEstimado: null,
    })
    expect(d.estado.ok).toBe(true)
  })
  it('recorrente a cada 12 meses', () => {
    const d = decidirVencimento(fd({ ...base, recorrente: 'on', intervaloMeses: '12', valorEstimado: '1.234,5'.replace('.', '') }), cats)
    expect(d.gravar).toMatchObject({ recorrente: true, intervaloMeses: 12, intervaloKm: null, valorEstimado: 1234.5 })
  })
  it('só km alvo basta', () => {
    const d = decidirVencimento(fd({ descricao: 'Óleo', categoriaId: '2', odometroAlvo: '80000' }), cats)
    expect(d.gravar).toMatchObject({ dataAlvo: null, odometroAlvo: 80000 })
  })
  it('exige ao menos um alvo', () => {
    const d = decidirVencimento(fd({ descricao: 'X', categoriaId: '2' }), cats)
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Informe a data alvo e/ou o km alvo.')
  })
  it('recorrente exige ao menos um intervalo', () => {
    const d = decidirVencimento(fd({ ...base, recorrente: 'on' }), cats)
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toContain('Vencimento recorrente precisa de intervalo em meses e/ou km.')
  })
  it('não recorrente descarta intervalos digitados', () => {
    const d = decidirVencimento(fd({ ...base, intervaloMeses: '12', intervaloKm: '10000' }), cats)
    expect(d.gravar).toMatchObject({ recorrente: false, intervaloMeses: null, intervaloKm: null })
  })
  it('recusa data impossível, categoria inválida e descrição vazia, ecoando os valores', () => {
    const d = decidirVencimento(fd({ descricao: ' ', categoriaId: '9', dataAlvo: '2027-02-31' }), cats)
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toEqual(
      expect.arrayContaining(['Informe a descrição.', 'Escolha uma categoria.', 'Informe uma data alvo válida.']),
    )
    expect(d.estado.valores?.dataAlvo).toBe('2027-02-31')
  })
  it.each([['0'], ['-1'], ['1,5'], ['abc']])('recusa intervalo %s', (v) => {
    const d = decidirVencimento(fd({ ...base, recorrente: 'on', intervaloMeses: v }), cats)
    expect(d.gravar).toBeNull()
  })
})

describe('decidirPagamento', () => {
  const ok = { id: '4', data: '2026-12-08', odometro: '76633', valor: '380,00' }
  it('lê pagamento válido', () => {
    const d = decidirPagamento(fd(ok))
    expect(d.vencimentoId).toBe(4)
    expect(d.gravar).toEqual({ data: '2026-12-08', odometro: 76633, valor: 380 })
  })
  it('recusa data impossível, odômetro vazio e valor zero', () => {
    const d = decidirPagamento(fd({ ...ok, data: '2026-02-30', odometro: '', valor: '0' }))
    expect(d.gravar).toBeNull()
    expect(d.estado.erros).toHaveLength(3)
    expect(d.estado.valores).toEqual({ data: '2026-02-30', odometro: '', valor: '0' })
  })
})

describe('ordenarPorUrgencia', () => {
  it('vencido, próximo, ok; por data dentro da situação', () => {
    const r = ordenarPorUrgencia([
      { n: 'a', situacao: 'ok' as const, dataAlvo: '2027-01-01' },
      { n: 'b', situacao: 'vencido' as const, dataAlvo: '2026-05-01' },
      { n: 'c', situacao: 'vencido' as const, dataAlvo: '2026-01-01' },
      { n: 'd', situacao: 'proximo' as const, dataAlvo: null },
    ])
    expect(r.map((x) => x.n)).toEqual(['c', 'b', 'd', 'a'])
  })
})
