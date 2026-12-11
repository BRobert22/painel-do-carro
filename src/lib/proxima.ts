/** Regra mais comum para agendar o próximo vencimento a partir de uma despesa. */
export interface RegraProxima {
  meses: number | null
  km: number | null
  /** "10.000 km ou 12 meses" */
  texto: string
}

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export function regraProxima(categoria: string): RegraProxima | null {
  switch (normalizar(categoria)) {
    case 'manutencao':
      return { meses: 12, km: 10_000, texto: '10.000 km ou 12 meses' }
    case 'seguro':
    case 'ipva':
    case 'licenciamento':
      return { meses: 12, km: null, texto: '12 meses' }
    default:
      return null
  }
}
