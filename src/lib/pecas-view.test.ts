import { describe, expect, it } from 'vitest'
import type { PecaCadastro } from '../db/repos/pecas'
import type { TrocaListada } from '../db/repos/trocas'
import type { Vencimento } from '../domain/vencimentos'
import { agruparPorGrupo, dividirSemRegistro, ehRecorrente, itensAtencao, montarPecas, trocaDaDespesa } from './pecas-view'

const peca = (id: number, nome: string, o: Partial<PecaCadastro> = {}): PecaCadastro => ({
  id,
  nome,
  ativa: true,
  vidaUtilKm: null,
  vidaUtilMeses: null,
  grupo: null,
  ...o,
})
let seq = 0
const troca = (pecaId: number, data: string, odometro: number): TrocaListada => ({
  id: ++seq,
  pecaId,
  peca: 'x',
  data,
  odometro,
  valor: null,
  observacao: null,
  odometroEstimado: false,
  despesaId: null,
})

describe('montarPecas', () => {
  it('peça ativa sem trocas aparece com emUso nulo', () => {
    const r = montarPecas([peca(1, 'Bateria')], [], '2026-12-11', 80_000)
    expect(r).toHaveLength(1)
    expect(r[0].emUso).toBeNull()
  })

  it('peça inativa sem trocas não aparece; com trocas aparece', () => {
    const pecas = [peca(1, 'Velha', { ativa: false }), peca(2, 'Outra', { ativa: false })]
    const r = montarPecas(pecas, [troca(2, '2026-01-01', 50_000)], '2026-12-11', 80_000)
    expect(r.map((x) => x.peca.nome)).toEqual(['Outra'])
  })

  it('ordena pela vida útil mais consumida primeiro, depois por nome', () => {
    const pecas = [
      peca(1, 'A nova', { vidaUtilKm: 10_000 }),
      peca(2, 'B gasta', { vidaUtilKm: 10_000 }),
      peca(3, 'C sem meta'),
      peca(4, 'D sem meta'),
    ]
    const trocas = [troca(1, '2026-11-01', 79_000), troca(2, '2026-01-01', 72_000), troca(3, '2026-01-01', 60_000)]
    const r = montarPecas(pecas, trocas, '2026-12-11', 80_000)
    expect(r.map((x) => x.peca.nome)).toEqual(['B gasta', 'A nova', 'C sem meta', 'D sem meta'])
  })

describe('trocaDaDespesa', () => {
  it('devolve o id da troca ligada à despesa, ou null', () => {
    const t = { ...troca(1, '2026-01-01', 50_000), despesaId: 9 }
    expect(trocaDaDespesa([t, troca(1, '2026-02-01', 51_000)], 9)).toBe(t.id)
    expect(trocaDaDespesa([t], 10)).toBeNull()
  })
})
})

describe('agruparPorGrupo', () => {
  it('agrupa na ordem dos sistemas do carro e preserva a ordem dentro de cada grupo', () => {
    const pecas = [
      peca(1, 'Bateria', { grupo: 'Elétrica' }),
      peca(2, 'Óleo do motor', { grupo: 'Motor' }),
      peca(3, 'Correia dentada', { grupo: 'Motor' }),
    ]
    const resumos = montarPecas(pecas, [], '2026-12-11', 80_000)
    const grupos = agruparPorGrupo(resumos, pecas)
    expect(grupos.map((g) => g.grupo)).toEqual(['Motor', 'Elétrica'])
    expect(grupos[0].resumos.map((r) => r.peca.nome)).toEqual(['Correia dentada', 'Óleo do motor'])
  })

  it('sem grupo usa o do catálogo pelo nome e, não achando, Outros', () => {
    const pecas = [peca(1, 'Pastilhas de freio'), peca(2, 'Coisa esquisita')]
    const grupos = agruparPorGrupo(montarPecas(pecas, [], '2026-12-11', null), pecas)
    expect(grupos.map((g) => g.grupo)).toEqual(['Freios', 'Outros'])
  })
})

const venc = (id: number, descricao: string, o: Partial<Vencimento> = {}): Vencimento => ({
  id,
  descricao,
  categoria: 'Manutenção',
  dataAlvo: null,
  odometroAlvo: null,
  recorrente: false,
  intervaloMeses: null,
  intervaloKm: null,
  valorEstimado: null,
  pago: false,
  ...o,
})
const HOJE = '2026-12-11'

describe('itensAtencao', () => {
  const atencao = (pecas: PecaCadastro[], trocas: TrocaListada[], vs: Vencimento[] = [], odo: number | null = 80_000) =>
    itensAtencao(montarPecas(pecas, trocas, HOJE, odo), vs, HOJE, odo)

  it('peça abaixo de 80% da vida útil não entra; a partir de 80% entra como próximo', () => {
    const p = [peca(1, 'Óleo', { vidaUtilMeses: 12 })]
    expect(atencao(p, [troca(1, '2026-02-26', 70_000)])).toEqual([])
    const r = atencao(p, [troca(1, '2026-02-11', 70_000)])
    expect(r).toEqual([
      { origem: 'peca', id: 1, nome: 'Óleo', situacao: 'proximo', texto: '10 de 12 meses', progresso: 0.83 },
    ])
  })

  it('peça acima de 100% entra como vencido, com o texto em km quando só tem meta em km', () => {
    const r = atencao([peca(1, 'Óleo', { vidaUtilKm: 10_000 })], [troca(1, '2026-11-01', 69_500)])
    expect(r[0]).toMatchObject({ situacao: 'vencido', texto: '10.500 km de 10.000 km' })
  })

  it('peça só com meta em meses usa o texto em meses', () => {
    const r = atencao([peca(1, 'Bateria', { vidaUtilMeses: 12 })], [troca(1, '2025-12-01', 50_000)])
    expect(r[0]).toMatchObject({ situacao: 'vencido', texto: '12,3 de 12 meses' })
  })

  it('peça sem troca não entra, mesmo com vida útil', () => {
    expect(atencao([peca(1, 'Óleo', { vidaUtilKm: 10_000, vidaUtilMeses: 12 })], [])).toEqual([])
  })

  it('peça inativa com troca no limite entra', () => {
    const p = [peca(1, 'Velha', { ativa: false, vidaUtilKm: 10_000 })]
    expect(atencao(p, [troca(1, '2026-01-01', 71_000)])).toHaveLength(1)
  })

  it('vencimento em dia não entra; atrasado e próximo entram com o texto do vencimento', () => {
    const vs = [
      venc(1, 'IPVA', { dataAlvo: '2027-06-01' }),
      venc(2, 'Seguro', { dataAlvo: '2026-12-08' }),
      venc(3, 'Licenciamento', { dataAlvo: '2026-12-20' }),
    ]
    const r = atencao([], [], vs)
    expect(r.map((i) => [i.origem, i.nome, i.situacao, i.texto])).toEqual([
      ['vencimento', 'Seguro', 'vencido', 'Atrasado 3 dias'],
      ['vencimento', 'Licenciamento', 'proximo', 'Em 9 dias'],
    ])
  })

  it('vencimento atrasado por data entra com a barra cheia', () => {
    const r = atencao([], [], [venc(2, 'Seguro', { dataAlvo: '2026-12-08' })])
    expect(r[0].progresso).toBe(1)
  })

  it('vencimento só por km com odômetro desconhecido não lança', () => {
    const r = atencao([], [], [venc(1, 'Revisão', { odometroAlvo: 90_000 })], null)
    expect(r).toEqual([])
  })

  it('ordena atrasados antes de próximos e, na mesma situação, maior progresso primeiro', () => {
    const pecas = [
      peca(1, 'Meio', { vidaUtilKm: 10_000 }),
      peca(2, 'Gasta', { vidaUtilKm: 10_000 }),
    ]
    const trocas = [troca(1, '2026-01-01', 71_500), troca(2, '2026-01-01', 69_000)]
    const r = atencao(pecas, trocas, [venc(9, 'Seguro', { dataAlvo: '2026-12-08' })])
    expect(r.map((i) => i.nome)).toEqual(['Gasta', 'Seguro', 'Meio'])
  })

  it('o mesmo nome como peça e como vencimento aparece duas vezes', () => {
    const r = atencao(
      [peca(1, 'Óleo', { vidaUtilKm: 10_000 })],
      [troca(1, '2026-01-01', 69_000)],
      [venc(2, 'Óleo', { dataAlvo: '2026-12-08' })],
    )
    expect(r.map((i) => i.origem).sort()).toEqual(['peca', 'vencimento'])
  })
})

describe('ehRecorrente', () => {
  const resumo = (n: number) =>
    montarPecas([peca(1, 'X')], Array.from({ length: n }, (_, i) => troca(1, `2026-0${i + 1}-01`, 50_000 + i * 1000)), HOJE, 80_000)[0]
  it('só com 2 ou mais trocas', () => {
    expect(ehRecorrente(resumo(0))).toBe(false)
    expect(ehRecorrente(resumo(1))).toBe(false)
    expect(ehRecorrente(resumo(2))).toBe(true)
  })
})

describe('dividirSemRegistro', () => {
  it('separa a peça sem troca e sem meta; as demais ficam em comRegistro', () => {
    const pecas = [
      peca(1, 'Sem nada'),
      peca(2, 'Só meta', { vidaUtilKm: 10_000 }),
      peca(3, 'Com troca'),
    ]
    const resumos = montarPecas(pecas, [troca(3, '2026-01-01', 50_000)], HOJE, 80_000)
    const { comRegistro, semRegistro } = dividirSemRegistro(resumos)
    expect(semRegistro.map((r) => r.peca.nome)).toEqual(['Sem nada'])
    expect(comRegistro.map((r) => r.peca.nome).sort()).toEqual(['Com troca', 'Só meta'])
  })
})
