import { describe, expect, it } from 'vitest'
import { validarAbastecimento } from './validacao'
import type { Abastecimento, NovoAbastecimento } from './tipos'

function ab(parcial: Partial<Abastecimento>): Abastecimento {
  return {
    id: 0,
    data: '2024-01-01',
    odometro: 0,
    litros: 30,
    valorPago: 207,
    tipo: 'gasolina_comum',
    tanqueCheio: true,
    precoTabela: null,
    ...parcial,
  }
}

function novo(parcial: Partial<NovoAbastecimento>): NovoAbastecimento {
  const { id: _id, ...resto } = ab({})
  return { ...resto, ...parcial }
}

const ctx = { capacidadeTanqueL: 50, hoje: '2024-12-01' }

describe('validarAbastecimento', () => {
  const existentes = [
    ab({ id: 1, data: '2024-08-02', odometro: 54920 }),
    ab({ id: 2, data: '2024-08-16', odometro: 55270 }),
    ab({ id: 3, data: '2024-09-01', odometro: 56037 }),
  ]

  it('lançamento válido devolve { erros: [], avisos: [] }', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-09-15', odometro: 56500 }),
      existentes,
      ctx,
    )
    expect(r).toEqual({ erros: [], avisos: [] })
  })

  it('odômetro menor que o do lançamento anterior é erro', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-09-15', odometro: 56000 }),
      existentes,
      ctx,
    )
    expect(r.erros).toHaveLength(1)
  })

  it('igual ao anterior é erro', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-09-15', odometro: 56037 }),
      existentes,
      ctx,
    )
    expect(r.erros).toHaveLength(1)
  })

  it('odômetro maior que o do lançamento posterior é erro', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-08-20', odometro: 56100 }),
      existentes,
      ctx,
    )
    expect(r.erros).toHaveLength(1)
  })

  it('mesma data com odômetros diferentes é aceito', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-08-16', odometro: 55200 }),
      existentes,
      ctx,
    )
    expect(r.erros).toEqual([])
  })

  it('litros zero e valor negativo geram erro e não lançam exceção', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-09-15', odometro: 56500, litros: 0, valorPago: -5 }),
      existentes,
      ctx,
    )
    expect(r.erros).toHaveLength(2)
  })

  it('editar o odômetro de um lançamento antigo compara só com os vizinhos, ignorando o próprio', () => {
    const c = { ...ctx, editandoId: 2 }
    const ok = validarAbastecimento(
      novo({ data: '2024-08-16', odometro: 55700 }),
      existentes,
      c,
    )
    expect(ok.erros).toEqual([])
    const ruim = validarAbastecimento(
      novo({ data: '2024-08-16', odometro: 56100 }),
      existentes,
      c,
    )
    expect(ruim.erros).toHaveLength(1)
  })

  it('litros acima da capacidade avisa; capacidade null não avisa', () => {
    const n = novo({ data: '2024-09-15', odometro: 56500, litros: 60, valorPago: 414 })
    expect(validarAbastecimento(n, existentes, ctx).avisos).toHaveLength(1)
    expect(
      validarAbastecimento(n, existentes, { ...ctx, capacidadeTanqueL: null }).avisos,
    ).toEqual([])
  })

  it('data futura avisa', () => {
    const r = validarAbastecimento(
      novo({ data: '2024-12-02', odometro: 57000 }),
      existentes,
      ctx,
    )
    expect(r.avisos).toHaveLength(1)
    expect(r.erros).toEqual([])
  })

  it('preço/L 69,9 contra média 6,9 avisa; com menos de 3 lançamentos do tipo não avisa', () => {
    const tres = [
      ab({ id: 1, data: '2024-08-02', odometro: 54920, litros: 30, valorPago: 207 }),
      ab({ id: 2, data: '2024-08-16', odometro: 55270, litros: 30, valorPago: 207 }),
      ab({ id: 3, data: '2024-09-01', odometro: 56037, litros: 30, valorPago: 207 }),
    ]
    const n = novo({ data: '2024-09-15', odometro: 56500, litros: 10, valorPago: 699 })
    expect(validarAbastecimento(n, tres, ctx).avisos).toHaveLength(1)
    expect(validarAbastecimento(n, tres.slice(0, 2), ctx).avisos).toEqual([])
  })
})
