'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface PontoConsumo {
  rotulo: string
  kmPorL: number
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function GraficoConsumo({ dados }: { dados: PontoConsumo[] }) {
  if (dados.length === 0) return <p className="vazio">Sem dados de consumo no período</p>
  return (
    <div role="img" aria-label="Gráfico de linha do consumo mensal em quilômetros por litro" className="grafico">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rotulo" fontSize={12} />
          <YAxis fontSize={12} width={40} domain={['auto', 'auto']} tickFormatter={fmt} />
          <Tooltip formatter={(v) => [`${fmt(Number(v))} km/L`, 'Consumo']} />
          <Line type="monotone" dataKey="kmPorL" name="km/L" stroke="#1d3b2a" strokeWidth={2} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
