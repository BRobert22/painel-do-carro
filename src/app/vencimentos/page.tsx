import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { odometroAtual } from '../../domain/odometro'
import type { SituacaoVencimento } from '../../domain/vencimentos'
import { BotaoExcluir } from '../../components/BotaoExcluir'
import { Confirmacao } from '../../components/Confirmacao'
import { EstadoVazio } from '../../components/EstadoVazio'
import { FormPagamento } from '../../components/FormPagamento'
import { Icone } from '../../components/Icone'
import { formatarMoeda, hojeSaoPaulo } from '../../lib/formato'
import { ordenarPorUrgencia } from '../../lib/vencimento-form'
import { detalharVencimento } from '../../lib/vencimento-view'
import { removerVencimento } from './actions'

export const dynamic = 'force-dynamic'

const GRUPOS: { situacao: SituacaoVencimento; titulo: string }[] = [
  { situacao: 'vencido', titulo: 'Atrasados' },
  { situacao: 'proximo', titulo: 'Vencem em breve' },
  { situacao: 'ok', titulo: 'Em dia' },
]

export default async function PaginaVencimentos({
  searchParams,
}: {
  searchParams: Promise<{ salvo?: string }>
}) {
  const { salvo } = await searchParams
  const [abertos, abastecimentos, despesas, veiculo] = await Promise.all([
    listarVencimentosAbertos(),
    listarAbastecimentos(),
    listarDespesas(),
    obterVeiculo(),
  ])
  const hoje = hojeSaoPaulo()
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial)
  const lista = ordenarPorUrgencia(
    abertos.map((v) => ({ ...v, ...detalharVencimento(v, hoje, odometro ?? 0) })),
  )

  return (
    <>
      <div className="topo">
        <h1 className="title">Vencimentos</h1>
        <Link href="/registrar?tipo=vencimento" className="btn sm q">
          <Icone nome="registrar" tamanho={20} />
          Novo
        </Link>
      </div>
      <Confirmacao salvo={salvo} />

      {lista.length === 0 ? (
        <EstadoVazio
          icone="vencimentos"
          titulo="Nenhum vencimento cadastrado"
          texto="Cadastre a troca de óleo, o IPVA ou o seguro para ver o que falta, por data ou por quilometragem."
          acao={{ href: '/registrar?tipo=vencimento', rotulo: 'Cadastrar vencimento' }}
        />
      ) : (
        GRUPOS.map((g) => {
          const itens = lista.filter((v) => v.situacao === g.situacao)
          if (itens.length === 0) return null
          return (
            <section key={g.situacao} aria-label={g.titulo} className="secao">
              <h2 className="status" data-situacao={g.situacao} style={{ fontWeight: 600, fontSize: 17 }}>
                {g.titulo} <span className="mudo" style={{ fontWeight: 400 }}>· {itens.length}</span>
              </h2>
              <div className="grade dois">
                {itens.map((v) => (
                  <article key={v.id} className="cartao" data-vencimento data-situacao={v.situacao}>
                    <div className="linha entre">
                      <div className="cresce">
                        <div className="titulo headline">{v.descricao}</div>
                        <div className="sub">{v.regra}</div>
                      </div>
                      <div className="direita">
                        <div className="figure-sm">{v.falta}</div>
                        {v.valorEstimado !== null && <div className="sub">{formatarMoeda(v.valorEstimado)}</div>}
                      </div>
                    </div>
                    {v.progresso !== null && (
                      <div
                        className="barra"
                        data-situacao={v.situacao}
                        style={{ margin: '12px 0' }}
                        role="img"
                        aria-label={`${Math.round(v.progresso * 100)}% do intervalo consumido`}
                      >
                        <i style={{ width: `${Math.round(v.progresso * 100)}%` }} />
                      </div>
                    )}
                    <div className="acoes-cartao">
                      <FormPagamento
                        id={v.id}
                        recorrente={v.recorrente}
                        valores={{
                          data: hoje,
                          odometro: odometro !== null && odometro > 0 ? String(odometro) : '',
                          valor: v.valorEstimado !== null ? String(v.valorEstimado).replace('.', ',') : '',
                        }}
                      />
                      <BotaoExcluir discreto acao={removerVencimento.bind(null, v.id)} descricao={`o vencimento "${v.descricao}"`} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )
        })
      )}
    </>
  )
}
