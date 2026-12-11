'use client'

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export interface PontoLinha {
  rotulo: string
  valor: number
}

const EIXO = { fontSize: 12, fill: 'var(--ink-subtle)' }

const FORMATOS = {
  consumo: new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  preco: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }),
}

/** Rótulos do eixo vertical, sem moeda, para caberem em 44px. */
const EIXOS = {
  consumo: FORMATOS.consumo,
  preco: new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
}

export type FormatoGrafico = keyof typeof FORMATOS

/**
 * Linha de uma única série: eixo vertical ajustado ao intervalo, média tracejada, pontos
 * anteriores vazados e o último cheio em destaque, com o valor ao lado.
 */
export function GraficoLinha({
  dados,
  media,
  formato,
  nome,
  descricao,
}: {
  dados: PontoLinha[]
  media?: number | null
  /** Funções não atravessam para componentes cliente: o formato vai por nome. */
  formato: FormatoGrafico
  nome: string
  descricao: string
}) {
  const formatar = (n: number) => FORMATOS[formato].format(n)
  const valores = dados.map((d) => d.valor).concat(media != null ? [media] : [])
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const folga = Math.max((max - min) * 0.25, max * 0.01)
  const ultimo = dados.length - 1

  return (
    <div role="img" aria-label={descricao} className="grafico">
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={dados} margin={{ top: 20, right: formato === 'preco' ? 76 : 40, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="rotulo" tick={EIXO} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis
            tick={EIXO}
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[min - folga, max + folga]}
            tickFormatter={(n: number) => EIXOS[formato].format(n)}
            tickCount={4}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: 10,
              color: 'var(--ink)',
              fontSize: 13,
            }}
            formatter={(v) => [formatar(Number(v)), nome]}
            cursor={{ stroke: 'var(--line-strong)' }}
          />
          {media != null && (
            <ReferenceLine y={media} stroke="var(--ink-subtle)" strokeDasharray="4 4" strokeWidth={1} />
          )}
          <Line
            type="linear"
            dataKey="valor"
            stroke="var(--accent)"
            strokeWidth={2.5}
            isAnimationActive={false}
            dot={(p: { cx?: number; cy?: number; index?: number; payload?: PontoLinha }) => {
              const { cx = 0, cy = 0, index = 0, payload } = p
              const chave = `${index}`
              if (index === ultimo) {
                return (
                  <g key={chave}>
                    <circle cx={cx} cy={cy} r={5} fill="var(--accent)" />
                    <text x={cx + 10} y={cy + 4} fill="var(--ink)" fontSize={13} fontWeight={600}>
                      {formatar(payload?.valor ?? 0)}
                    </text>
                  </g>
                )
              }
              return <circle key={chave} cx={cx} cy={cy} r={4} fill="var(--surface)" stroke="var(--chart-muted)" strokeWidth={1.5} />
            }}
            activeDot={{ r: 5, fill: 'var(--accent)' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
