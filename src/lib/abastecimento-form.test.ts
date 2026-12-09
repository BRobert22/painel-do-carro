import { describe, expect, it } from 'vitest'
import type { Abastecimento } from '../domain/tipos'
import { decidirAbastecimento } from './abastecimento-form'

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
