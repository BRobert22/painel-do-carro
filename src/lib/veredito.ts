export interface Veredito {
  situacao: 'favoravel' | 'desfavoravel' | 'neutro'
  sentido: 'acima' | 'abaixo'
  /** Diferença absoluta contra a referência, em % inteiro. */
  percentual: number
}

/** Diferença abaixo deste limite é variação normal entre tanques. */
const LIMITE = 0.05

export function veredito(atual: number, referencia: number, melhor: 'menor' | 'maior'): Veredito | null {
  if (referencia <= 0) return null
  const diferenca = (atual - referencia) / referencia
  const situacao =
    Math.abs(diferenca) < LIMITE
      ? 'neutro'
      : diferenca < 0 === (melhor === 'menor')
        ? 'favoravel'
        : 'desfavoravel'
  return {
    situacao,
    sentido: diferenca < 0 ? 'abaixo' : 'acima',
    percentual: Math.round(Math.abs(diferenca) * 100),
  }
}

export function textoSelo(v: Veredito, tipo: 'custo' | 'media'): string {
  if (v.situacao === 'neutro') return tipo === 'custo' ? 'estável' : 'na média'
  if (tipo === 'media') return `${v.percentual}% ${v.sentido} da média`
  return `${v.percentual}% ${v.sentido === 'abaixo' ? 'menor' : 'maior'} que antes`
}
