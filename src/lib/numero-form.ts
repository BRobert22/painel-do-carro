/** Número digitado em pt-BR: com vírgula, os pontos são milhares; sem vírgula, o ponto é decimal. */
export function lerDigitado(s: string): number {
  const t = s.trim()
  if (t === '') return NaN
  return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t)
}

/** Texto de um número para exibir em campo calculado: vírgula decimal, sem milhares. */
export function paraCampo(n: number, minimo: number, maximo: number): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: minimo,
    maximumFractionDigits: maximo,
    useGrouping: false,
  })
}

export type CampoValor = 'valor' | 'litros' | 'preco'

export interface Triade {
  valor: number
  litros: number
  preco: number
}

/**
 * Dos três campos (valor pago, litros, preço por litro) o usuário informa dois; o terceiro
 * sai da conta. `calculado` é o campo que não está entre os dois últimos editados.
 */
export function resolverTriade(
  entradas: Record<CampoValor, string>,
  calculado: CampoValor,
): Triade | null {
  const v = lerDigitado(entradas.valor)
  const l = lerDigitado(entradas.litros)
  const p = lerDigitado(entradas.preco)
  if (calculado === 'preco') {
    return v > 0 && l > 0 ? { valor: v, litros: l, preco: v / l } : null
  }
  if (calculado === 'litros') {
    return v > 0 && p > 0 ? { valor: v, litros: v / p, preco: p } : null
  }
  return l > 0 && p > 0 ? { valor: l * p, litros: l, preco: p } : null
}
