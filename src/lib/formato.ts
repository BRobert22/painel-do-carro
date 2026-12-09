const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const litros = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
})
const duasCasas = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const dataSP = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })

export function formatarMoeda(n: number): string {
  return moeda.format(n)
}

export function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export function formatarLitros(n: number): string {
  return litros.format(n)
}

export function formatarKmPorL(n: number): string {
  return duasCasas.format(n)
}

export function formatarPrecoLitro(n: number): string {
  return moeda.format(Math.round(n * 100) / 100)
}

export function hojeSaoPaulo(): string {
  return dataSP.format(new Date())
}

/** 'YYYY-MM' -> 'mm/aaaa'. */
export function formatarMes(mes: string): string {
  const [a, m] = mes.split('-')
  return `${m}/${a}`
}
