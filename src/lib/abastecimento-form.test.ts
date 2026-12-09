import { describe, expect, it } from 'vitest'
import type { Abastecimento } from '../domain/tipos'
import { decidirAbastecimento, ecoarValores } from './abastecimento-form'

const ex: Abastecimento[] = [
  { id: 1, data: '2024-08-01', odometro: 1000, litros: 30, valorPago: 180, tipo: 'gasolina_comum', tanqueCheio: true, precoTabela: null },
]
const ctx = { capacidadeTanqueL: 40, hoje: '2024-09-01' }
function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const base = { data: '2024-08-10', odometro: '1500', litros: '30', valorPago: '180', tipo: 'gasolina_comum', tanqueCheio: 'on' }

describe('decidirAbastecimento', () => {
  it('grava lançamento válido', () => {
    const d = decidirAbastecimento(fd(base), ex, ctx)
    expect(d.gravar).not.toBeNull()
  })
  it('erro com odômetro menor que o anterior, não grava', () => {
    const d = decidirAbastecimento(fd({ ...base, odometro: '900' }), ex, ctx)
    expect(d.gravar).toBeNull()
    expect(d.estado.erros.length).toBeGreaterThan(0)
  })
  it('aviso de capacidade exige confirmação', () => {
    const d = decidirAbastecimento(fd({ ...base, litros: '50', valorPago: '300' }), ex, ctx)
    expect(d.gravar).toBeNull()
    expect(d.estado.avisos.length).toBeGreaterThan(0)
    const c = decidirAbastecimento(fd({ ...base, litros: '50', valorPago: '300', confirmado: 'on' }), ex, ctx)
    expect(c.gravar).not.toBeNull()
  })
  it('id indica edição', () => {
    const d = decidirAbastecimento(fd({ ...base, odometro: '1100', id: '1' }), ex, ctx)
    expect(d.editandoId).toBe(1)
    expect(d.gravar).not.toBeNull()
  })
})

describe('eco dos valores digitados', () => {
  it('ecoarValores devolve strings cruas, checkbox e id', () => {
    const f = fd({ ...base, id: '7', precoTabela: '6,19' })
    expect(ecoarValores(f)).toEqual({
      id: '7', data: '2024-08-10', odometro: '1500', litros: '30', valorPago: '180',
      tipo: 'gasolina_comum', tanqueCheio: true, precoTabela: '6,19',
    })
    const g = fd({ ...base })
    g.delete('tanqueCheio')
    expect(ecoarValores(g).tanqueCheio).toBe(false)
  })
  it('erro devolve os valores digitados', () => {
    const d = decidirAbastecimento(fd({ ...base, odometro: '900', tipo: 'etanol' }), ex, ctx)
    expect(d.estado.valores).toMatchObject({ odometro: '900', tipo: 'etanol', tanqueCheio: true })
  })
  it('aviso em edição devolve valores e id; reenvio com confirmado grava os mesmos', () => {
    const entrada = { ...base, litros: '50', valorPago: '300', id: '1', odometro: '1100' }
    const d = decidirAbastecimento(fd(entrada), ex, ctx)
    expect(d.gravar).toBeNull()
    expect(d.estado.valores).toMatchObject({ id: '1', litros: '50', odometro: '1100' })
    const v = d.estado.valores!
    const reenvio = fd({ ...v, tanqueCheio: 'on', confirmado: 'on' } as Record<string, string>)
    const c = decidirAbastecimento(reenvio, ex, ctx)
    expect(c.editandoId).toBe(1)
    expect(c.gravar).toMatchObject({ litros: 50, valorPago: 300, odometro: 1100 })
    expect(c.estado.valores).toBeUndefined()
  })
})
