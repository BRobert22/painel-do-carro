import { describe, expect, it } from 'vitest'
import { odometroAtual } from './odometro'
import { resumirPeca, type PecaBase, type TrocaBase } from './pecas'

const oleo: PecaBase = { id: 1, nome: 'Óleo e filtro', vidaUtilKm: 10_000, vidaUtilMeses: 12 }
let seq = 0
const troca = (data: string, odometro: number, o: Partial<TrocaBase> = {}): TrocaBase => ({
  id: ++seq,
  pecaId: 1,
  data,
  odometro,
  valor: null,
  observacao: null,
  ...o,
})

describe('resumirPeca', () => {
  it('quanto a troca anterior durou em km e meses', () => {
    const r = resumirPeca(oleo, [troca('2025-03-01', 45_000), troca('2025-09-01', 55_000)], '2025-10-01', 56_000)
    expect(r.duracoes).toHaveLength(1)
    expect(r.duracoes[0].km).toBe(10_000)
    expect(r.duracoes[0].meses).toBe(6)
    expect(r.duracaoMediaKm).toBe(10_000)
  })

  it('a última troca é a peça em uso, com km rodados e percentual da vida útil', () => {
    const r = resumirPeca(oleo, [troca('2025-03-01', 45_000), troca('2025-09-01', 55_000)], '2025-10-01', 61_200)
    expect(r.emUso?.troca.odometro).toBe(55_000)
    expect(r.emUso?.kmRodados).toBe(6_200)
    expect(r.emUso?.percentualKm).toBe(62)
    expect(r.emUso?.meses).toBe(1)
    expect(r.emUso?.percentualMeses).toBe(8)
  })

  it('custo por km só quando houve valor e uma troca seguinte', () => {
    const r = resumirPeca(
      oleo,
      [troca('2025-03-01', 45_000, { valor: 300 }), troca('2025-09-01', 55_000, { valor: 320 })],
      '2025-10-01',
      56_000,
    )
    expect(r.duracoes[0].custoPorKm).toBeCloseTo(0.03)
    const sem = resumirPeca(oleo, [troca('2025-03-01', 45_000), troca('2025-09-01', 55_000)], '2025-10-01', 56_000)
    expect(sem.duracoes[0].custoPorKm).toBeNull()
  })

  it('troca seguinte com km menor ou igual vira durabilidade em km nula, sem negativo', () => {
    const r = resumirPeca(
      oleo,
      [troca('2025-03-01', 50_000, { valor: 300 }), troca('2025-09-01', 48_000)],
      '2025-10-01',
      52_000,
    )
    expect(r.duracoes[0].km).toBeNull()
    expect(r.duracoes[0].custoPorKm).toBeNull()
    expect(r.duracaoMediaKm).toBeNull()
  })

  it('peça sem trocas não quebra', () => {
    const r = resumirPeca(oleo, [], '2025-10-01', 56_000)
    expect(r.duracoes).toEqual([])
    expect(r.emUso).toBeNull()
    expect(r.duracaoMediaKm).toBeNull()
  })

  it('ordena por data e depois por km, independente da ordem de entrada', () => {
    const r = resumirPeca(oleo, [troca('2025-09-01', 55_000), troca('2025-03-01', 45_000)], '2025-10-01', 56_000)
    expect(r.duracoes[0].troca.odometro).toBe(45_000)
    expect(r.emUso?.troca.odometro).toBe(55_000)
  })

  it('média da durabilidade usa só as durações com km válido', () => {
    const r = resumirPeca(
      oleo,
      [troca('2024-01-01', 30_000), troca('2024-07-01', 38_000), troca('2025-01-01', 50_000)],
      '2025-02-01',
      51_000,
    )
    expect(r.duracaoMediaKm).toBe(10_000)
  })

  it('sem vida útil os percentuais são nulos; sem odômetro atual os km em uso são nulos', () => {
    const livre: PecaBase = { ...oleo, vidaUtilKm: null, vidaUtilMeses: null }
    const r = resumirPeca(livre, [troca('2025-03-01', 45_000)], '2025-10-01', 56_000)
    expect(r.emUso?.kmRodados).toBe(11_000)
    expect(r.emUso?.percentualKm).toBeNull()
    expect(r.emUso?.percentualMeses).toBeNull()
    expect(resumirPeca(oleo, [troca('2025-03-01', 45_000)], '2025-10-01', null).emUso?.kmRodados).toBeNull()
  })
})

describe('odometroAtual com trocas', () => {
  it('considera o km das trocas', () => {
    expect(odometroAtual([{ odometro: 1000 }], [], null, [{ odometro: 1500 }])).toBe(1500)
    expect(odometroAtual([], [], null, [])).toBeNull()
  })
})
