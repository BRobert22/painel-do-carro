import { listarVencimentosAbertos } from '../../../../db/repos/vencimentos'
import { gerarCsv } from '../../../../lib/csv'
import { formatarData } from '../../../../lib/formato'

export const dynamic = 'force-dynamic'

export async function GET() {
  const itens = await listarVencimentosAbertos()
  const csv = gerarCsv(
    ['Descrição', 'Categoria', 'Data alvo', 'Km alvo', 'Repete', 'Intervalo (meses)', 'Intervalo (km)', 'Valor estimado (R$)'],
    itens.map((v) => [
      v.descricao,
      v.categoria,
      v.dataAlvo ? formatarData(v.dataAlvo) : null,
      v.odometroAlvo,
      v.recorrente ? 'Sim' : 'Não',
      v.intervaloMeses,
      v.intervaloKm,
      v.valorEstimado,
    ]),
  )
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="vencimentos.csv"',
    },
  })
}
