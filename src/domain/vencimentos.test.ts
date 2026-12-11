import { describe, expect, it } from 'vitest'
import { gerarProximo, situacaoVencimento, somarMeses, type Vencimento } from './vencimentos'

function venc(p: Partial<Vencimento> = {}): Vencimento {
  return {
    id: 1,
    descricao: 'Teste',
    categoria: 'outros',
    dataAlvo: null,
    odometroAlvo: null,
    recorrente: false,
    intervaloMeses: null,
    intervaloKm: null,
    valorEstimado: null,
    pago: false,
    ...p,
  }
}

describe('somarMeses', () => {
  it('limita o dia ao ultimo do mes de destino', () => {
    expect(somarMeses('2025-01-31', 1)).toBe('2025-02-28')
  })
  it('29/02 de ano bissexto + 12 meses cai em 28/02', () => {
    expect(somarMeses('2024-02-29', 12)).toBe('2025-02-28')
  })
  it('atravessa a virada de ano', () => {
    expect(somarMeses('2025-11-15', 3)).toBe('2026-02-15')
  })
  it('mantem 29/02 em ano bissexto de destino', () => {
    expect(somarMeses('2023-01-31', 13)).toBe('2024-02-29')
  })
})

describe('situacaoVencimento', () => {
  const hoje = '2026-12-09'
  it('vencido por data', () => {
    expect(situacaoVencimento(venc({ dataAlvo: '2026-12-08' }), hoje, 0)).toBe('vencido')
  })
  it('vencido por km', () => {
    expect(situacaoVencimento(venc({ odometroAlvo: 80000 }), hoje, 80000)).toBe('vencido')
  })
  it('proximo por 30 dias', () => {
    expect(situacaoVencimento(venc({ dataAlvo: '2027-01-08' }), hoje, 0)).toBe('proximo')
  })
  it('31 dias ainda e ok', () => {
    expect(situacaoVencimento(venc({ dataAlvo: '2027-01-09' }), hoje, 0)).toBe('ok')
  })
  it('hoje nao e vencido, e proximo', () => {
    expect(situacaoVencimento(venc({ dataAlvo: hoje }), hoje, 0)).toBe('proximo')
  })
  it('proximo por 2.000 km', () => {
    expect(situacaoVencimento(venc({ odometroAlvo: 82000 }), hoje, 80000)).toBe('proximo')
  })
  it('2.001 km ainda e ok', () => {
    expect(situacaoVencimento(venc({ odometroAlvo: 82001 }), hoje, 80000)).toBe('ok')
  })
  it('ok', () => {
    expect(
      situacaoVencimento(venc({ dataAlvo: '2027-06-01', odometroAlvo: 90000 }), hoje, 80000),
    ).toBe('ok')
  })
  it('vale o pior criterio', () => {
    expect(
      situacaoVencimento(venc({ dataAlvo: '2026-12-01', odometroAlvo: 90000 }), hoje, 80000),
    ).toBe('vencido')
  })
})

describe('gerarProximo', () => {
  it('anual ancorado: IPVA com dataAlvo 2026-01-20 pago em 2025-12-10 gera 2027-01-20', () => {
    const p = gerarProximo(
      venc({ dataAlvo: '2026-01-20', recorrente: true, intervaloMeses: 12 }),
      { data: '2025-12-10', odometro: 70000 },
    )
    expect(p).toEqual({
      descricao: 'Teste',
      categoria: 'outros',
      dataAlvo: '2027-01-20',
      odometroAlvo: null,
      recorrente: true,
      intervaloMeses: 12,
      intervaloKm: null,
      valorEstimado: null,
      pago: false,
    })
  })
  it('por km e meses: troca de oleo', () => {
    const p = gerarProximo(
      venc({ dataAlvo: '2026-12-01', recorrente: true, intervaloMeses: 12, intervaloKm: 10000 }),
      { data: '2026-12-08', odometro: 76633 },
    )
    expect(p?.dataAlvo).toBe('2027-12-08')
    expect(p?.odometroAlvo).toBe(86633)
    expect(p?.pago).toBe(false)
  })
  it('so por km (sem intervalo de meses): sem data alvo, odometro alvo = pago + km', () => {
    const p = gerarProximo(
      venc({ dataAlvo: '2026-12-01', odometroAlvo: 70000, recorrente: true, intervaloKm: 5000 }),
      { data: '2026-12-08', odometro: 71000 },
    )
    expect(p?.dataAlvo).toBeNull()
    expect(p?.odometroAlvo).toBe(76000)
    expect(p?.pago).toBe(false)
  })
  it('recorrente sem nenhum intervalo: copia sem alvo (comportamento atual, documentado)', () => {
    const p = gerarProximo(
      venc({ dataAlvo: '2026-12-01', recorrente: true }),
      { data: '2026-12-08', odometro: 71000 },
    )
    expect(p).not.toBeNull()
    expect(p?.dataAlvo).toBeNull()
    expect(p?.odometroAlvo).toBeNull()
    expect(p?.recorrente).toBe(true)
    expect(p?.pago).toBe(false)
  })
  it('nao recorrente retorna null', () => {
    expect(gerarProximo(venc(), { data: '2026-12-08', odometro: 1 })).toBeNull()
  })
})
