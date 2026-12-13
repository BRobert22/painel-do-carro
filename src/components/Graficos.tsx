import { pontosLinha } from '../lib/grafico'

/** Barras a partir de zero, com o primeiro e o último rótulo embaixo. */
export function BarrasMensais({
  dados,
  destacarUltima,
  descricao,
}: {
  dados: { rotulo: string; valor: number }[]
  destacarUltima: boolean
  descricao: string
}) {
  const max = Math.max(...dados.map((d) => d.valor))
  return (
    <div role="img" aria-label={descricao}>
      <div className="barras">
        {dados.map((d, i) => (
          <i
            key={d.rotulo}
            className={destacarUltima && i === dados.length - 1 ? 'alerta' : undefined}
            style={{ height: `${max > 0 ? (d.valor / max) * 100 : 0}%` }}
          />
        ))}
      </div>
      <div className="linha entre legenda">
        <span>{dados[0].rotulo}</span>
        <span>{dados[dados.length - 1].rotulo}</span>
      </div>
    </div>
  )
}

/** Tendência sem eixos; o último ponto fica marcado. */
export function LinhaPreco({ valores, descricao }: { valores: number[]; descricao: string }) {
  const pontos = pontosLinha(valores, 300, 44, 4)
  const [x, y] = pontos.split(' ').at(-1)!.split(',')
  return (
    <svg className="linha-preco" viewBox="0 0 300 44" role="img" aria-label={descricao}>
      <polyline points={pontos} />
      <circle cx={x} cy={y} r={3.5} />
    </svg>
  )
}
