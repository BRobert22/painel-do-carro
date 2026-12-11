import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { listarPecas } from '../../db/repos/pecas'
import { listarTrocas } from '../../db/repos/trocas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { odometroAtual } from '../../domain/odometro'
import { Confirmacao } from '../../components/Confirmacao'
import { EstadoVazio } from '../../components/EstadoVazio'
import { Icone } from '../../components/Icone'
import { formatarData, formatarMoeda, hojeSaoPaulo } from '../../lib/formato'
import { agruparPorGrupo, montarPecas } from '../../lib/pecas-view'

export const dynamic = 'force-dynamic'

const km = (n: number) => `${n.toLocaleString('pt-BR')} km`
const mesesTexto = (n: number) => `${String(n).replace('.', ',')} ${n === 1 ? 'mês' : 'meses'}`

export default async function PaginaPecas({
  searchParams,
}: {
  searchParams: Promise<{ salvo?: string }>
}) {
  const { salvo } = await searchParams
  const [pecas, trocas, abastecimentos, despesas, veiculo] = await Promise.all([
    listarPecas(true),
    listarTrocas(),
    listarAbastecimentos(),
    listarDespesas(),
    obterVeiculo(),
  ])
  const hoje = hojeSaoPaulo()
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial, trocas)
  const resumos = montarPecas(pecas, trocas, hoje, odometro)
  const grupos = agruparPorGrupo(resumos, pecas)
  const trocasPorPeca = new Map<number, typeof trocas>()
  for (const t of trocas) trocasPorPeca.set(t.pecaId, [...(trocasPorPeca.get(t.pecaId) ?? []), t])

  return (
    <>
      <div className="topo">
        <h1 className="title">Peças</h1>
        <Link href="/registrar?tipo=manutencao" className="btn sm q">
          <Icone nome="registrar" tamanho={20} />
          Manutenção
        </Link>
      </div>
      <Confirmacao salvo={salvo} />

      {trocas.length === 0 ? (
        <EstadoVazio
          icone="pecas"
          titulo="Nenhuma troca registrada"
          texto="Registre a troca do óleo, dos pneus e de outras peças com o km do carro para ver quanto cada uma já rodou e quanto durou."
          acao={{ href: '/registrar?tipo=manutencao', rotulo: 'Registrar manutenção' }}
        />
      ) : (
        grupos.map(({ grupo, resumos: doGrupo }) => (
        <section key={grupo} aria-label={grupo}>
        <h2 className="headline" style={{ margin: '16px 0 8px' }}>{grupo}</h2>
        <div className="grade dois">
          {doGrupo.map((r) => {
            const historico = trocasPorPeca.get(r.peca.id) ?? []
            const progresso = Math.max(r.emUso?.percentualKm ?? 0, r.emUso?.percentualMeses ?? 0)
            return (
              <article key={r.peca.id} className="cartao" data-peca>
                <div className="linha entre">
                  <div className="cresce">
                    <div className="titulo headline">
                      {r.peca.nome}
                      {!pecas.find((p) => p.id === r.peca.id)?.ativa && <span className="mudo"> · inativa</span>}
                    </div>
                    <div className="sub">
                      {r.peca.vidaUtilKm !== null || r.peca.vidaUtilMeses !== null
                        ? `Vida útil: ${[
                            r.peca.vidaUtilKm !== null ? km(r.peca.vidaUtilKm) : null,
                            r.peca.vidaUtilMeses !== null ? `${r.peca.vidaUtilMeses} meses` : null,
                          ]
                            .filter(Boolean)
                            .join(' ou ')}`
                        : 'Sem vida útil esperada'}
                    </div>
                  </div>
                  {r.emUso && r.emUso.kmRodados !== null && (
                    <div className="direita">
                      <div className="figure-sm">{km(r.emUso.kmRodados)}</div>
                      <div className="sub">{mesesTexto(r.emUso.meses)} em uso</div>
                    </div>
                  )}
                </div>

                {r.emUso ? (
                  (r.emUso.percentualKm !== null || r.emUso.percentualMeses !== null) && (
                    <div
                      className="barra"
                      data-situacao={progresso >= 100 ? 'vencido' : progresso >= 80 ? 'proximo' : undefined}
                      style={{ margin: '12px 0' }}
                      role="img"
                      aria-label={`${progresso}% da vida útil consumida`}
                    >
                      <i style={{ width: `${Math.min(100, progresso)}%` }} />
                    </div>
                  )
                ) : (
                  <p className="sub" style={{ margin: '12px 0' }}>Nenhuma troca registrada.</p>
                )}

                {r.duracaoMediaKm !== null && (
                  <p className="sub">Durou em média {km(Math.round(r.duracaoMediaKm))}.</p>
                )}

                {historico.length > 0 && (
                  <ul style={{ marginTop: 8 }}>
                    {historico.map((t) => {
                      const d = r.duracoes.find((x) => x.troca.id === t.id)
                      return (
                        <li key={t.id}>
                          <Link
                            href={`/registrar?tipo=manutencao&editar=${t.id}`}
                            className="li"
                            aria-label={`Editar troca de ${r.peca.nome} de ${formatarData(t.data)}`}
                          >
                            <span className="cresce">
                              <span className="titulo">
                                {formatarData(t.data)} · {t.odometroEstimado ? '≈ ' : ''}{km(t.odometro)}
                                {t.odometroEstimado && (
                                  <span className="sub" title="Km estimado pela data, entre dois abastecimentos. Edite a troca para corrigir."> · estimado</span>
                                )}
                              </span>
                              <span className="sub" style={{ display: 'block' }}>
                                {d
                                  ? d.km !== null
                                    ? `Durou ${km(d.km)} e ${mesesTexto(d.meses)}${d.custoPorKm !== null ? ` · ${formatarMoeda(d.custoPorKm)}/km` : ''}`
                                    : `Durou ${mesesTexto(d.meses)} (km inconsistente)`
                                  : 'Em uso'}
                                {t.codigo ? ` · cód. ${t.codigo}` : ''}
                                {t.observacao ? ` · ${t.observacao}` : ''}
                              </span>
                            </span>
                            {t.valor !== null && <span className="valor">{formatarMoeda(t.valor)}</span>}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
        </section>
        ))
      )}
    </>
  )
}
