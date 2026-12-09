import { listarDespesas } from '../../../../db/repos/despesas'
import { gerarCsv } from '../../../../lib/csv'
import { formatarData } from '../../../../lib/formato'

export const dynamic = 'force-dynamic'

export async function GET() {
  const itens = (await listarDespesas()).reverse() // repositório devolve novo -> antigo
  const csv = gerarCsv(
    ['Data', 'Categoria', 'Descrição', 'Valor (R$)', 'Odômetro (km)', 'Fornecedor'],
    itens.map((d) => [formatarData(d.data), d.categoria, d.descricao, d.valor, d.odometro, d.fornecedor]),
  )
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="despesas.csv"',
    },
  })
}
