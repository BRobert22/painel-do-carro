import { describe, expect, it } from 'vitest'
import type { Abastecimento } from './tipos'
import { limiteEtanol } from './etanol'

const ab = (id: number, data: string, odometro: number, litros: number, valorPago: number, tipo: Abastecimento['tipo'] = 'gasolina_comum'): Abastecimento => ({
  id, data, odometro, litros, valorPago, tipo, tanqueCheio: true, precoTabela: null,
})

describe('limiteEtanol', () => {
  const hist = [
    ab(1, '2026-01-01', 1000, 30, 180), ab(2, '2026-02-01', 1300, 30, 180),
    ab(3, '2026-03-01', 1600, 30, 120, 'etanol'), ab(4, '2026-04-01', 1800, 25, 100, 'etanol'),
    ab(5, '2026-05-01', 2100, 30, 171),
  ]

  it('usa o índice do histórico quando há intervalos puros dos dois', () => {
    const r = limiteEtanol(hist)!
    expect(r.origem).toBe('historico')
    expect(r.indice).toBeCloseTo(0.8)
    expect(r.limite).toBeCloseTo(4.56)
  })

  it('sem intervalo puro de etanol, usa 70%', () => {
    const r = limiteEtanol(hist.slice(0, 2))!
    expect(r.origem).toBe('padrao')
    expect(r.limite).toBeCloseTo(4.2)
  })

  it('sem gasolina não há limite', () => {
    expect(limiteEtanol([ab(1, '2026-01-01', 1000, 30, 120, 'etanol')])).toBeNull()
  })
})
