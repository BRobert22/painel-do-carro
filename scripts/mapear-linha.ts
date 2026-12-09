import type { NovoAbastecimento } from '../src/domain/tipos'

export interface LinhaPlanilha {
  data: Date
  odometro: number
  litros: number
  precoCheio: number | null
  valorTotal: number
  cashback: number | null
}

function arredondar2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function formatarDataUtc(d: Date): string {
  const a = String(d.getUTCFullYear()).padStart(4, '0')
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dia = String(d.getUTCDate()).padStart(2, '0')
  return `${a}-${m}-${dia}`
}

export function mapearLinha(l: LinhaPlanilha): NovoAbastecimento {
  const parcial = Number.isInteger(l.valorTotal) && l.valorTotal < 200
  return {
    data: formatarDataUtc(l.data),
    odometro: l.odometro,
    litros: l.litros,
    valorPago: arredondar2(l.valorTotal - (l.cashback ?? 0)),
    tipo: 'gasolina_comum',
    tanqueCheio: !parcial,
    precoTabela: l.precoCheio,
  }
}
