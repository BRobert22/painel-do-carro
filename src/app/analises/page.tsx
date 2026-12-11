import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { EstadoVazio } from '../../components/EstadoVazio'
import { GraficoLinha } from '../../components/GraficoLinha'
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

export default async function PaginaAnalises({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string | string[] }>
}) {
  const periodo = lerPeriodo((await searchParams).periodo)
  const [abastecimentos, despesas] = await Promise.all([listarAbastecimentos(), listarDespesas()])
  const a = montarAnalises(abastecimentos, despesas, periodo, hojeSaoPaulo())
  const r = a.resumo
  const total = r.gastoCombustivel + r.gastoDespesas
  const maiorCategoria = a.custoPorCategoria[0]?.valor ?? 0
  const menorCusto = Math.min(
    ...a.porCombustivel.flatMap((c) => (c.custoPorKm === null ? [] : [c.custoPorKm])),
  )
  const ultimoConsumo = a.consumoMensal[a.consumoMensal.length - 1]
  const ultimoPreco = a.precoMensal[a.precoMensal.length - 1]

  return (
    <>
      <div className="topo">
        <h1 className="title">Análises</h1>
      </div>
      <nav className="seg" aria-label="Período">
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

      {abastecimentos.length === 0 ? (
        <EstadoVazio
          icone="analises"
          titulo="Nenhum abastecimento registrado"
          texto="As análises aparecem depois de dois tanques cheios: é entre eles que o consumo é calculado."
          acao={{ href: '/registrar', rotulo: 'Registrar abastecimento' }}
        />
      ) : (
        <>
          <section className="cartao" aria-labelledby="custo">
            <h2 id="custo" className="rotulo" style={{ fontWeight: 400 }}>Custo por km, combustível e despesas</h2>
            {r.custoTotalUso === null ? (
              <>
                <div className="numero-linha"><span className="figure-xl falta">{TRACO}</span></div>
                <p className="sub">Dados insuficientes: o custo por km precisa de ao menos dois abastecimentos no período.</p>
              </>
            ) : (
              <>
                <div className="numero-linha">
                  <span className="figure-xl acento">{formatarMoeda(r.custoTotalUso)}</span>
                  <span className="unidade">/ km</span>
                </div>
                <p className="sub">
                  {formatarMoeda(total)} em {r.kmRodados.toLocaleString('pt-BR')} km.
                  {r.custoPorKmCombustivel !== null && ` Só combustível: ${formatarMoeda(r.custoPorKmCombustivel)} / km.`}
                </p>
              </>
            )}
          </section>

          <div className="grade dois">
            <section className="cartao" aria-labelledby="consumo">
              <div className="cartao-titulo">
                <h2 id="consumo">Consumo por mês</h2>
                {a.consumoMedioPeriodo !== null && (
                  <span className="sub">Média {formatarKmPorL(a.consumoMedioPeriodo)} km/L</span>
                )}
              </div>
              {a.consumoMensal.length < 2 ? (
                <p className="sub">
                  {ultimoConsumo
                    ? `${formatarMes(ultimoConsumo.mes)}: ${formatarKmPorL(ultimoConsumo.kmPorL)} km/L. `
                    : ''}
                  Dados insuficientes: o gráfico precisa de consumo em dois meses.
                </p>
              ) : (
                <GraficoLinha
                  dados={a.consumoMensal.map((c) => ({ rotulo: formatarMes(c.mes), valor: c.kmPorL }))}
                  media={a.consumoMedioPeriodo}
                  formato="consumo"
                  nome="km/L"
                  descricao="Gráfico de linha do consumo mensal em quilômetros por litro"
                />
              )}
            </section>

            <section className="cartao" aria-labelledby="preco">
              <div className="cartao-titulo">
                <h2 id="preco">Preço médio por litro</h2>
                {ultimoPreco && <span className="sub">Último {formatarPrecoLitro(ultimoPreco.preco)} / L</span>}
              </div>
              {a.precoMensal.length < 2 ? (
                <p className="sub">
                  {ultimoPreco ? `${formatarMes(ultimoPreco.mes)}: ${formatarPrecoLitro(ultimoPreco.preco)} / L. ` : ''}
                  Dados insuficientes: o gráfico precisa de abastecimentos em dois meses.
                </p>
              ) : (
                <GraficoLinha
                  dados={a.precoMensal.map((p) => ({ rotulo: formatarMes(p.mes), valor: p.preco }))}
                  formato="preco"
                  nome="R$ / L"
                  descricao="Gráfico de linha do preço médio por litro, por mês"
                />
              )}
            </section>
          </div>

          <div className="grade dois">
            <section className="cartao" aria-labelledby="propriedade">
              <div className="cartao-titulo">
                <h2 id="propriedade">Custo total de uso</h2>
                <span className="sub">{formatarMoeda(total)}</span>
              </div>
              {a.custoPorCategoria.length === 0 ? (
                <p className="sub">Nenhum gasto no período.</p>
              ) : (
                <ul>
                  {a.custoPorCategoria.map((c, i) => (
                    <li key={c.rotulo} className="categoria-barra">
                      <span>{c.rotulo}</span>
                      <span className="figure-sm">{formatarMoeda(c.valor)}</span>
                      <div className={`barra${i === 0 ? ' acento' : ''}`} aria-hidden="true">
                        <i style={{ width: `${maiorCategoria > 0 ? (c.valor / maiorCategoria) * 100 : 0}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="cartao" aria-labelledby="combustivel">
              <div className="cartao-titulo">
                <h2 id="combustivel">Por combustível</h2>
              </div>
              <div className="tabela-rolagem">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th scope="col">Combustível</th>
                      <th scope="col">km/L</th>
                      <th scope="col">R$/km</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.porCombustivel.map((c) => (
                      <tr key={c.chave} className={c.custoPorKm !== null && c.custoPorKm === menorCusto ? 'destaque' : undefined}>
                        <td>{c.rotulo}</td>
                        <td>{c.kmPorL === null ? TRACO : formatarKmPorL(c.kmPorL)}</td>
                        <td>{c.custoPorKm === null ? TRACO : formatarMoeda(c.custoPorKm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="legenda" style={{ marginTop: 8 }}>
                Considera só tanques cheios com o mesmo combustível; intervalos mistos ficam de fora.
              </p>
            </section>
          </div>

          <section className="cartao" aria-labelledby="mensal">
            <div className="cartao-titulo">
              <h2 id="mensal">Resumo mensal</h2>
            </div>
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th scope="col">Mês</th>
                    <th scope="col">Abastecimentos</th>
                    <th scope="col">Litros</th>
                    <th scope="col">Valor pago</th>
                    <th scope="col">R$/L</th>
                    <th scope="col">Km rodados</th>
                    <th scope="col">km/L</th>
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
                      <td>{l.kmPorL === null ? TRACO : formatarKmPorL(l.kmPorL)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  )
}
