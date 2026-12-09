'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface BarraTipo {
  rotulo: string
  kmPorL: number
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function GraficoConsumoPorTipo({ dados }: { dados: BarraTipo[] }) {
  if (dados.length === 0) return <p className="vazio">Sem dados de consumo no período</p>
  return (
    <div role="img" aria-label="Gráfico de barras do consumo em km/L por tipo de combustível" className="grafico">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rotulo" fontSize={11} interval={0} />
          <YAxis fontSize={12} width={40} tickFormatter={fmt} />
          <Tooltip formatter={(v) => [`${fmt(Number(v))} km/L`, 'Consumo']} />
          <Bar dataKey="kmPorL" name="km/L" fill="#2f5a42" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
