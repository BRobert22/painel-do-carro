import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { EstadoVazio } from '../../components/EstadoVazio'
import { BarrasMensais, LinhaPreco } from '../../components/Graficos'
import { Selo } from '../../components/Selo'
import { montarAnalises } from '../../lib/analises'
import {
  formatarKmPorL,
  formatarLitros,
  formatarMes,
  formatarMoeda,
  formatarPercentual,
  formatarPrecoLitro,
  hojeSaoPaulo,
  rotuloOutras,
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
  const principais = a.custoPorCategoria.slice(0, 3)
  const outras = a.custoPorCategoria.slice(3)
  const ultimoConsumo = a.consumoMensal[a.consumoMensal.length - 1]
  const ultimoPreco = a.precoMensal[a.precoMensal.length - 1]
  // A média mostrada é a mesma que o selo compara.
  const mediaConsumo = a.mediaConsumoComparada ?? a.consumoMedioPeriodo
  const despesasPorKm =
    r.custoTotalUso === null || r.custoPorKmCombustivel === null ? null : r.custoTotalUso - r.custoPorKmCombustivel

  const linhaCategoria = (c: { rotulo: string; valor: number }) => (
    <li key={c.rotulo} className="li entre">
      <span>{c.rotulo}</span>
      <span>
        <span className="figure-sm">{formatarMoeda(c.valor)}</span>{' '}
        <span className="sub">{formatarPercentual(c.valor, total)}</span>
      </span>
    </li>
  )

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
            <div className="cartao-titulo">
              <h2 id="custo" className="rotulo" style={{ fontWeight: 400 }}>Custo por km</h2>
              {a.comparacaoCusto && (
                <Selo
                  veredito={a.comparacaoCusto.veredito}
                  tipo="custo"
                  prefixo={a.comparacaoCusto.base === 'combustivel' ? 'Combustível: ' : ''}
                />
              )}
            </div>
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
                {r.custoPorKmCombustivel !== null && despesasPorKm !== null && (
                  <>
                    <div className="partes" aria-hidden="true">
                      <i style={{ flexGrow: r.custoPorKmCombustivel }} />
                      {despesasPorKm > 0 && <i style={{ flexGrow: despesasPorKm }} />}
                    </div>
                    <div className="linha entre legenda">
                      <span>Combustível {formatarMoeda(r.custoPorKmCombustivel)}</span>
                      <span>Despesas {formatarMoeda(despesasPorKm)}</span>
                    </div>
                  </>
                )}
                <p className="sub">
                  {formatarMoeda(total)} em {r.kmRodados.toLocaleString('pt-BR')} km.
                </p>
              </>
            )}
          </section>

          <div className="grade dois">
            <section className="cartao" aria-labelledby="consumo">
              <div className="cartao-titulo">
                <h2 id="consumo">Consumo</h2>
                {a.vereditoConsumo && <Selo veredito={a.vereditoConsumo} tipo="media" />}
              </div>
              {ultimoConsumo && (
                <div className="numero-linha">
                  <span className="figure-md">{formatarKmPorL(ultimoConsumo.kmPorL)}</span>
                  <span className="sub">
                    km/L em {formatarMes(ultimoConsumo.mes)}
                    {mediaConsumo !== null && ` · média ${formatarKmPorL(mediaConsumo)}`}
                  </span>
                </div>
              )}
              {a.consumoMensal.length < 2 ? (
                <p className="sub">Dados insuficientes: o gráfico precisa de consumo em dois meses.</p>
              ) : (
                <BarrasMensais
                  dados={a.consumoMensal.map((c) => ({ rotulo: formatarMes(c.mes), valor: c.kmPorL }))}
                  destacarUltima={a.vereditoConsumo?.situacao === 'desfavoravel'}
                  descricao={`Consumo mensal em km/L: ${a.consumoMensal
                    .map((c) => `${formatarMes(c.mes)} ${formatarKmPorL(c.kmPorL)}`)
                    .join(', ')}`}
                />
              )}
            </section>

            <section className="cartao" aria-labelledby="preco">
              <div className="cartao-titulo">
                <h2 id="preco">Preço do litro</h2>
                {a.vereditoPreco && <Selo veredito={a.vereditoPreco} tipo="media" />}
              </div>
              {ultimoPreco && (
                <div className="numero-linha">
                  <span className="figure-md">{formatarPrecoLitro(ultimoPreco.preco)}</span>
                  <span className="sub">
                    média de {formatarMes(ultimoPreco.mes)}
                    {a.faixaPreco && a.precoMensal.length > 1 &&
                      ` · de ${formatarPrecoLitro(a.faixaPreco.min)} a ${formatarPrecoLitro(a.faixaPreco.max)}`}
                  </span>
                </div>
              )}
              {a.precoMensal.length < 2 ? (
                <p className="sub">Dados insuficientes: o gráfico precisa de abastecimentos em dois meses.</p>
              ) : (
                <LinhaPreco
                  valores={a.precoMensal.map((p) => p.preco)}
                  descricao={`Preço médio do litro por mês: ${a.precoMensal
                    .map((p) => `${formatarMes(p.mes)} ${formatarPrecoLitro(p.preco)}`)
                    .join(', ')}`}
                />
              )}
            </section>

            {a.etanol && (
              <section className="cartao" aria-labelledby="etanol">
                <div className="cartao-titulo">
                  <h2 id="etanol">Etanol ou gasolina?</h2>
                </div>
                <p>
                  Etanol compensa até <span className="figure-sm">{formatarPrecoLitro(a.etanol.limite)} / L</span>
                </p>
                <p className="sub">
                  {a.etanol.origem === 'historico'
                    ? `Pelo seu histórico (${Math.round(a.etanol.indice * 100)}% do km/L da gasolina)`
                    : 'Regra padrão de 70%'}
                  , com a gasolina a {formatarPrecoLitro(a.etanol.precoGasolina)}.
                </p>
              </section>
            )}

            <section className="cartao" aria-labelledby="propriedade">
              <div className="cartao-titulo">
                <h2 id="propriedade">Para onde foi</h2>
                <span className="sub">{formatarMoeda(total)}</span>
              </div>
              {a.custoPorCategoria.length === 0 ? (
                <p className="sub">Nenhum gasto no período.</p>
              ) : (
                <>
                  <ul>{principais.map(linhaCategoria)}</ul>
                  {outras.length > 0 && (
                    <details className="recolhido">
                      <summary>{rotuloOutras(outras.length)}</summary>
                      <ul>{outras.map(linhaCategoria)}</ul>
                    </details>
                  )}
                </>
              )}
            </section>
          </div>

          <section className="cartao" aria-labelledby="mensal">
            <details className="recolhido">
              <summary>
                <h2 id="mensal">Resumo mensal</h2>
              </summary>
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
            </details>
          </section>
        </>
      )}
    </>
  )
}
