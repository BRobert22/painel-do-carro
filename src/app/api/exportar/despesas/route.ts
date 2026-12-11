import { listarDespesas } from '../../../../db/repos/despesas'
import { gerarCsv } from '../../../../lib/csv'
import { formatarData, hojeSaoPaulo } from '../../../../lib/formato'
import { intervaloDoPeriodo, lerPeriodo } from '../../../../lib/periodo'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const periodo = lerPeriodo(new URL(req.url).searchParams.get('periodo') ?? undefined)
  const { inicio, fim } = intervaloDoPeriodo(periodo, hojeSaoPaulo())
  // repositório devolve novo -> antigo
  const itens = (await listarDespesas()).filter((d) => d.data >= inicio && d.data <= fim).reverse()
  const csv = gerarCsv(
    ['Data', 'Categoria', 'Descrição', 'Valor (R$)', 'Parcelas', 'Odômetro (km)', 'Fornecedor'],
    itens.map((d) => [formatarData(d.data), d.categoria, d.descricao, d.valor, d.parcelas, d.odometro, d.fornecedor]),
  )
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="despesas${periodo === 'tudo' ? '' : `-${periodo}`}.csv"`,
    },
  })
}
