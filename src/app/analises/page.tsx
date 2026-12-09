import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { existeVeiculo } from '../../db/repos/veiculo'
import { GraficoConsumo } from '../../components/GraficoConsumo'
import { GraficoConsumoPorTipo } from '../../components/GraficoConsumoPorTipo'
import { GraficoPreco } from '../../components/GraficoPreco'
import { montarAnalises } from '../../lib/analises'
import {
  formatarKmPorL,
  formatarLitros,
  formatarMes,
  formatarMoeda,
  formatarPrecoLitro,
  hojeSaoPaulo,
} from '../../lib/formato'
import { lerPeriodo, PERIODOS } from '../../lib/periodo'

export const dynamic = 'force-dynamic'

const TRACO = '—'
const moeda = (n: number | null) => (n === null ? TRACO : formatarMoeda(n))

export default async function PaginaAnalises({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string | string[] }>
}) {
  const periodo = lerPeriodo((await searchParams).periodo)
  const temVeiculo = await existeVeiculo()
  const [abastecimentos, despesas] = temVeiculo
    ? await Promise.all([listarAbastecimentos(), listarDespesas()])
    : [[], []]
  const a = montarAnalises(abastecimentos, despesas, periodo, hojeSaoPaulo())
  const r = a.resumo

  return (
    <>
      <h1>Análises</h1>
      <nav className="periodos" aria-label="Período">
        {PERIODOS.map((p) => (
          <Link
            key={p.valor}
            href={`/analises?periodo=${p.valor}`}
            aria-current={p.valor === periodo ? 'page' : undefined}
          >
            {p.rotulo}
          </Link>
        ))}
      </nav>

      <div className="cartoes">
        <div className="cartao"><span className="rotulo">Custo por km (combustível)</span><strong>{moeda(r.custoPorKmCombustivel)}</strong></div>
        <div className="cartao"><span className="rotulo">Custo total de uso por km</span><strong>{moeda(r.custoTotalUso)}</strong></div>
        <div className="cartao"><span className="rotulo">Gasto com combustível</span><strong>{formatarMoeda(r.gastoCombustivel)}</strong></div>
        <div className="cartao"><span className="rotulo">Gasto com despesas</span><strong>{formatarMoeda(r.gastoDespesas)}</strong></div>
        <div className="cartao"><span className="rotulo">Litros</span><strong>{formatarLitros(r.litros)}</strong></div>
        <div className="cartao"><span className="rotulo">Preço médio por litro</span><strong>{r.precoMedioPorLitro === null ? TRACO : formatarPrecoLitro(r.precoMedioPorLitro)}</strong></div>
      </div>

      <h2>Consumo mensal (km/L)</h2>
      <GraficoConsumo dados={a.consumoMensal.map((c) => ({ rotulo: formatarMes(c.mes), kmPorL: c.kmPorL }))} />

      <h2>Consumo por tipo (km/L)</h2>
      <GraficoConsumoPorTipo
        dados={a.porTipo.flatMap((t) => (t.kmPorL === null ? [] : [{ rotulo: t.rotulo, kmPorL: t.kmPorL }]))}
      />

      <h2>Preço médio por litro</h2>
      <GraficoPreco dados={a.precoMensal.map((p) => ({ rotulo: formatarMes(p.mes), preco: p.preco }))} />

      <h2>Resumo mensal</h2>
      {a.tabela.length === 0 ? (
        <p className="vazio">Nenhum abastecimento no período</p>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col">Abastecimentos</th>
                <th scope="col">Litros</th>
                <th scope="col">Valor pago</th>
                <th scope="col">Preço médio</th>
                <th scope="col">Km rodados</th>
                <th scope="col">Consumo</th>
              </tr>
            </thead>
            <tbody>
              {a.tabela.map((l) => (
                <tr key={l.mes}>
                  <td>{formatarMes(l.mes)}</td>
                  <td>{l.abastecimentos}</td>
                  <td>{formatarLitros(l.litros)}</td>
                  <td>{formatarMoeda(l.valorPago)}</td>
                  <td>{l.precoMedio === null ? TRACO : formatarPrecoLitro(l.precoMedio)}</td>
                  <td>{l.kmRodados.toLocaleString('pt-BR')}</td>
                  <td>{l.kmPorL === null ? TRACO : `${formatarKmPorL(l.kmPorL)} km/L`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
