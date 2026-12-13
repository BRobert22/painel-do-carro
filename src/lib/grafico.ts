/** Pontos de um `<polyline>` sem eixos: o menor valor embaixo, o maior no alto. */
export function pontosLinha(valores: number[], largura: number, altura: number, margem: number): string {
  const min = Math.min(...valores)
  const faixa = Math.max(...valores) - min
  const passo = valores.length > 1 ? (largura - 2 * margem) / (valores.length - 1) : 0
  const arredondar = (n: number) => Math.round(n * 10) / 10
  return valores
    .map((v, i) => {
      const y = faixa === 0 ? altura / 2 : altura - margem - ((v - min) / faixa) * (altura - 2 * margem)
      return `${arredondar(margem + i * passo)},${arredondar(y)}`
    })
    .join(' ')
}
