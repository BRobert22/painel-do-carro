import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarCategorias } from '../../db/repos/categorias'
import { listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { situacaoVencimento } from '../../domain/vencimentos'
import { FormPagamento } from '../../components/FormPagamento'
import { FormVencimento } from '../../components/FormVencimento'
import { formatarData, formatarMoeda, hojeSaoPaulo } from '../../lib/formato'
import { ordenarPorUrgencia } from '../../lib/vencimento-form'
import { removerVencimento } from './actions'
import { BotaoExcluir } from '../../components/BotaoExcluir'

export const dynamic = 'force-dynamic'

const ROTULO = { vencido: 'Vencido', proximo: 'Próximo', ok: 'Em dia' } as const

export default async function PaginaVencimentos() {
  const [abertos, categorias, abastecimentos] = await Promise.all([
    listarVencimentosAbertos(),
    listarCategorias(),
    listarAbastecimentos(),
  ])
  const hoje = hojeSaoPaulo()
  const odometroAtual = abastecimentos.reduce((m, a) => Math.max(m, a.odometro), 0)
  const lista = ordenarPorUrgencia(
    abertos.map((v) => ({ ...v, situacao: situacaoVencimento(v, hoje, odometroAtual) })),
  )

  return (
    <>
      <h1>Novo vencimento</h1>
      <FormVencimento
        categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))}
        valores={{
          descricao: '', categoriaId: '', dataAlvo: '', odometroAlvo: '', recorrente: false,
          intervaloMeses: '', intervaloKm: '', valorEstimado: '',
        }}
      />

      <h1>Vencimentos</h1>
      {lista.length === 0 ? (
        <p className="vazio">Nenhum vencimento em aberto</p>
      ) : (
        <ul className="lista">
          {lista.map((v) => (
            <li key={v.id} className="item" data-vencimento data-situacao={v.situacao}>
              <div className="linha">
                <strong>{v.descricao}</strong>
                <span className="selo">{ROTULO[v.situacao]}</span>
              </div>
              <div className="linha">
                <span>{v.categoria}</span>
                <span>{v.valorEstimado !== null ? formatarMoeda(v.valorEstimado) : ''}</span>
              </div>
              <div className="linha">
                <span>{v.dataAlvo ? `Até ${formatarData(v.dataAlvo)}` : ''}</span>
                <span>{v.odometroAlvo !== null ? `Aos ${v.odometroAlvo.toLocaleString('pt-BR')} km` : ''}</span>
              </div>
              {v.recorrente && (
                <div className="linha">
                  <span>
                    Repete a cada{' '}
                    {[
                      v.intervaloMeses !== null ? `${v.intervaloMeses} meses` : null,
                      v.intervaloKm !== null ? `${v.intervaloKm.toLocaleString('pt-BR')} km` : null,
                    ].filter(Boolean).join(' / ')}
                  </span>
                </div>
              )}
              <FormPagamento
                id={v.id}
                valores={{
                  data: hoje,
                  odometro: odometroAtual > 0 ? String(odometroAtual) : '',
                  valor: v.valorEstimado !== null ? String(v.valorEstimado) : '',
                }}
              />
              <div className="acoes">
                <BotaoExcluir
                  acao={removerVencimento.bind(null, v.id)}
                  descricao={`o vencimento "${v.descricao}"`}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
