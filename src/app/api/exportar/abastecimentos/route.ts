import { listarAbastecimentos } from '../../../../db/repos/abastecimentos'
import { gerarCsv } from '../../../../lib/csv'
import { formatarData } from '../../../../lib/formato'

export const dynamic = 'force-dynamic'

const ROTULOS = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
} as const

export async function GET() {
  const itens = await listarAbastecimentos() // já em ordem cronológica (antigo -> novo)
  const csv = gerarCsv(
    ['Data', 'Odômetro (km)', 'Litros', 'Tipo', 'Tanque cheio', 'Valor pago (R$)', 'Preço de tabela (R$/L)', 'Preço por litro (R$/L)'],
    itens.map((a) => [
      formatarData(a.data),
      a.odometro,
      a.litros,
      ROTULOS[a.tipo],
      a.tanqueCheio ? 'Sim' : 'Não',
      a.valorPago,
      a.precoTabela,
      a.litros > 0 ? Math.round((a.valorPago / a.litros) * 100) / 100 : null,
    ]),
  )
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="abastecimentos.csv"',
    },
  })
}
