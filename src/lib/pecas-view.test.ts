import { describe, expect, it } from 'vitest'
import type { PecaCadastro } from '../db/repos/pecas'
import type { TrocaListada } from '../db/repos/trocas'
import { agruparPorGrupo, montarPecas, trocaDaDespesa } from './pecas-view'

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
