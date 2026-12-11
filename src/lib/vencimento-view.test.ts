import { describe, expect, it } from 'vitest'
import type { Vencimento } from '../domain/vencimentos'
import { detalharVencimento } from './vencimento-view'

const venc = (p: Partial<Vencimento>): Vencimento => ({
  id: 1, descricao: 'Troca de óleo e filtro', categoria: 'Manutenção', dataAlvo: null, odometroAlvo: null,
  recorrente: false, intervaloMeses: null, intervaloKm: null, valorEstimado: null, pago: false, ...p,
})
const hoje = '2026-12-09'

describe('detalharVencimento', () => {
  it('por km: o que falta e quanto do intervalo foi consumido', () => {
    const d = detalharVencimento(
      venc({ odometroAlvo: 50_000, recorrente: true, intervaloKm: 10_000 }),
      hoje,
      48_312,
    )
    expect(d.situacao).toBe('proximo')
    expect(d.falta).toBe('Faltam 1.688 km')
    expect(d.regra).toBe('a cada 10.000 km')
    expect(d.progresso).toBeCloseTo(0.8312)
  })

  it('atrasado por km', () => {
    const d = detalharVencimento(venc({ odometroAlvo: 48_000 }), hoje, 48_812)
    expect(d.situacao).toBe('vencido')
    expect(d.falta).toBe('Atrasado 812 km')
    expect(d.progresso).toBeNull()
  })

  it('por data: em N dias, e atrasado em dias', () => {
    expect(detalharVencimento(venc({ dataAlvo: '2026-12-29' }), hoje, 0).falta).toBe('Em 20 dias')
    expect(detalharVencimento(venc({ dataAlvo: '2026-12-10' }), hoje, 0).falta).toBe('Em 1 dia')
    expect(detalharVencimento(venc({ dataAlvo: '2026-12-09' }), hoje, 0).falta).toBe('Vence hoje')
    expect(detalharVencimento(venc({ dataAlvo: '2026-12-01' }), hoje, 0).falta).toBe('Atrasado 8 dias')
  })

  it('com data e km vale o pior dos dois', () => {
    const d = detalharVencimento(
      venc({ dataAlvo: '2027-06-01', odometroAlvo: 48_400 }),
      hoje,
      48_312,
    )
    expect(d.situacao).toBe('proximo')
    expect(d.falta).toBe('Faltam 88 km')
  })

  it('regra com data e km e regra de meta única', () => {
    expect(detalharVencimento(venc({ recorrente: true, intervaloMeses: 12, intervaloKm: 10_000, dataAlvo: '2027-01-01' }), hoje, 0).regra)
      .toBe('a cada 12 meses ou 10.000 km')
    expect(detalharVencimento(venc({ dataAlvo: '2027-01-20' }), hoje, 0).regra).toBe('até 20/01/2027')
  })
})
