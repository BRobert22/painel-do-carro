import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { listarPecas } from '../../db/repos/pecas'
import { listarTrocas } from '../../db/repos/trocas'
import { listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { obterVeiculo } from '../../db/repos/veiculo'
import { odometroAtual } from '../../domain/odometro'
import { Confirmacao } from '../../components/Confirmacao'
import { EstadoVazio } from '../../components/EstadoVazio'
import { FaixaAtencao } from '../../components/FaixaAtencao'
import { Icone } from '../../components/Icone'
import { LinhaPeca } from '../../components/LinhaPeca'
import { hojeSaoPaulo } from '../../lib/formato'
import { agruparPorGrupo, dividirSemRegistro, itensAtencao, montarPecas } from '../../lib/pecas-view'

export const dynamic = 'force-dynamic'

export default async function PaginaPecas({
  searchParams,
}: {
  searchParams: Promise<{ salvo?: string; abrir?: string }>
}) {
  const { salvo, abrir } = await searchParams
  const abrirId = abrir ? Number(abrir) : null
  const [pecas, trocas, abastecimentos, despesas, veiculo, vencimentos] = await Promise.all([
    listarPecas(true),
    listarTrocas(),
    listarAbastecimentos(),
    listarDespesas(),
    obterVeiculo(),
    listarVencimentosAbertos(),
  ])
  const hoje = hojeSaoPaulo()
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial, trocas)
  const resumos = montarPecas(pecas, trocas, hoje, odometro)
  const grupos = agruparPorGrupo(resumos, pecas)
  const atencao = itensAtencao(resumos, vencimentos, hoje, odometro)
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
        <>
          <FaixaAtencao itens={atencao} />
          {grupos.map(({ grupo, resumos: doGrupo }) => {
            const { comRegistro, semRegistro } = dividirSemRegistro(doGrupo)
            return (
              <section key={grupo} aria-label={grupo}>
                <h2 className="headline" style={{ margin: '16px 0 8px' }}>{grupo}</h2>
                {comRegistro.map((r) => (
                  <LinhaPeca
                    key={r.peca.id}
                    resumo={r}
                    trocas={trocasPorPeca.get(r.peca.id) ?? []}
                    ativa={pecas.find((p) => p.id === r.peca.id)?.ativa ?? true}
                    aberta={r.peca.id === abrirId}
                  />
                ))}
                {semRegistro.length > 0 && (
                  <details className="sem-registro">
                    <summary>Sem registro ({semRegistro.length})</summary>
                    <p className="sub">{semRegistro.map((r) => r.peca.nome).join(', ')}</p>
                  </details>
                )}
              </section>
            )
          })}
        </>
      )}
    </>
  )
}
