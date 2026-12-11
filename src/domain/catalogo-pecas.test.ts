import { describe, expect, it } from 'vitest'
import { CATALOGO_PECAS, GRUPOS_PECAS, buscarOpcoesPeca, opcoesDePeca, type OpcaoCatalogo } from './catalogo-pecas'

describe('catálogo de peças', () => {
  it('todo item pertence a um grupo conhecido e não repete nome', () => {
    const nomes = CATALOGO_PECAS.map((p) => p.nome.toLowerCase())
    expect(new Set(nomes).size).toBe(nomes.length)
    for (const p of CATALOGO_PECAS) expect(GRUPOS_PECAS).toContain(p.grupo)
    expect(CATALOGO_PECAS.length).toBeGreaterThanOrEqual(40)
  })
})

describe('opcoesDePeca', () => {
  it('une peças do banco e do catálogo sem repetir (ignora acento e caixa)', () => {
    const opcoes = opcoesDePeca([{ id: 7, nome: 'oleo do motor', grupo: null, vidaUtilKm: 5_000, vidaUtilMeses: 6 }])
    const oleo = opcoes.filter((o) => o.nome.toLowerCase().includes('óleo do motor') || o.nome === 'oleo do motor')
    expect(oleo).toHaveLength(1)
    expect(oleo[0].id).toBe(7)
    expect(oleo[0].vidaUtilKm).toBe(5_000)
  })

  it('peça do banco sem grupo herda o grupo do catálogo de mesmo nome', () => {
    const opcoes = opcoesDePeca([{ id: 1, nome: 'Óleo do motor', grupo: null, vidaUtilKm: null, vidaUtilMeses: null }])
    expect(opcoes.find((o) => o.id === 1)?.grupo).toBe('Motor')
  })

  it('itens só do catálogo vêm sem id e com a vida útil sugerida', () => {
    const opcoes = opcoesDePeca([])
    const pastilha = opcoes.find((o) => o.nome === 'Pastilhas de freio')
    expect(pastilha?.id).toBeNull()
    expect(pastilha?.vidaUtilKm).toBeGreaterThan(0)
  })
})

describe('buscarOpcoesPeca', () => {
  const opcoes: OpcaoCatalogo[] = opcoesDePeca([])
  it('encontra sem acento e em qualquer posição do nome', () => {
    expect(buscarOpcoesPeca(opcoes, 'pastilha').map((o) => o.nome)).toContain('Pastilhas de freio')
    expect(buscarOpcoesPeca(opcoes, 'CORREIA').length).toBeGreaterThan(0)
  })
  it('também encontra pelo nome do grupo', () => {
    const r = buscarOpcoesPeca(opcoes, 'freios')
    expect(r.length).toBeGreaterThan(2)
    expect(r.every((o) => o.grupo === 'Freios' || o.nome.toLowerCase().includes('freio'))).toBe(true)
  })
  it('sem termo devolve tudo; sem resultado, lista vazia', () => {
    expect(buscarOpcoesPeca(opcoes, '')).toHaveLength(opcoes.length)
    expect(buscarOpcoesPeca(opcoes, 'zzzz')).toEqual([])
  })
})
