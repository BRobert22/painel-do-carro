'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface PontoPreco {
  rotulo: string
  preco: number
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function GraficoPreco({ dados }: { dados: PontoPreco[] }) {
  if (dados.length === 0) return <p className="vazio">Sem abastecimentos no período</p>
  return (
    <div role="img" aria-label="Gráfico do preço médio por litro, por mês" className="grafico">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rotulo" fontSize={12} />
          <YAxis fontSize={12} width={44} domain={['auto', 'auto']} tickFormatter={fmt} />
          <Tooltip formatter={(v) => [`R$ ${fmt(Number(v))}`, 'Preço médio/L']} />
          <Line type="monotone" dataKey="preco" name="R$/L" stroke="#b5651d" strokeWidth={2} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
