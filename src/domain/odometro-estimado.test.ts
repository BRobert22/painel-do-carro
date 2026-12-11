import { describe, expect, it } from 'vitest'
import { estimarOdometro } from './odometro-estimado'

const ab = (data: string, odometro: number) => ({ data, odometro })
const lista = [ab('2026-01-01', 10_000), ab('2026-03-01', 12_000), ab('2026-05-01', 14_000)]

describe('estimarOdometro', () => {
  it('interpola pela data entre os dois abastecimentos vizinhos', () => {
    // 2026-01-01 -> 2026-03-01 são 59 dias; 2026-01-31 está a 30 dias (30/59 de 2.000 km)
    const e = estimarOdometro('2026-01-31', lista)
    expect(e?.odometro).toBe(11_017)
    expect(e?.entre).toEqual({ de: '2026-01-01', ate: '2026-03-01' })
  })

  it('na data exata de um abastecimento usa o odômetro dele', () => {
    expect(estimarOdometro('2026-03-01', lista)?.odometro).toBe(12_000)
  })

  it('não estima antes do primeiro nem depois do último abastecimento', () => {
    expect(estimarOdometro('2025-12-31', lista)).toBeNull()
    expect(estimarOdometro('2026-05-02', lista)).toBeNull()
  })

  it('não estima sem abastecimentos ou com data inválida', () => {
    expect(estimarOdometro('2026-02-01', [])).toBeNull()
    expect(estimarOdometro('', lista)).toBeNull()
  })

  it('ignora a ordem da lista e odômetros que andam para trás', () => {
    const embaralhada = [lista[2], lista[0], ab('2026-02-01', 9_000), lista[1]]
    // o de 9.000 em fev quebra a sequência: entre jan e mar usa jan(10.000) e mar(12.000)
    expect(estimarOdometro('2026-01-31', embaralhada)?.odometro).toBe(11_017)
  })
})
