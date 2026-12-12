import Link from 'next/link'
import type { TrocaListada } from '../db/repos/trocas'
import type { ResumoPeca } from '../domain/pecas'
import { formatarData, formatarMoeda } from '../lib/formato'
import { ehRecorrente } from '../lib/pecas-view'
import { Icone } from './Icone'

const km = (n: number) => `${n.toLocaleString('pt-BR')} km`
const mesesTexto = (n: number) => `${String(n).replace('.', ',')} ${n === 1 ? 'mês' : 'meses'}`

function textoVidaUtil(r: ResumoPeca): string {
  const { vidaUtilKm, vidaUtilMeses } = r.peca
  if (vidaUtilKm === null && vidaUtilMeses === null) return 'Sem vida útil esperada'
  const partes = [vidaUtilKm !== null ? km(vidaUtilKm) : null, vidaUtilMeses !== null ? `${vidaUtilMeses} meses` : null]
  return `Vida útil: ${partes.filter(Boolean).join(' ou ')}`
}

export function LinhaPeca({
  resumo: r,
  trocas,
  ativa,
  aberta = false,
}: {
  resumo: ResumoPeca
  trocas: TrocaListada[]
  ativa: boolean
  aberta?: boolean
}) {
  const progresso = Math.max(r.emUso?.percentualKm ?? 0, r.emUso?.percentualMeses ?? 0)
  const temMeta = r.emUso !== null && (r.emUso.percentualKm !== null || r.emUso.percentualMeses !== null)
  const recorrente = ehRecorrente(r)

  return (
    <details id={`peca-${r.peca.id}`} className="linha-peca" data-peca open={aberta}>
      <summary>
        <span className="linha entre">
          <span className="cresce">
            <span className="titulo headline">
              {r.peca.nome}
              {!ativa && <span className="mudo"> · inativa</span>}
            </span>
            {recorrente && (
              <span className="selo-recorrente" title="Peça trocada mais de uma vez: dá para saber quanto costuma durar">
                {r.duracaoMediaKm !== null ? `dura ~${km(Math.round(r.duracaoMediaKm))}` : 'recorrente'}
              </span>
            )}
            {r.emUso?.troca.valor != null && (
              <span className="sub" style={{ display: 'block' }}>
                Última troca {formatarMoeda(r.emUso.troca.valor)}
              </span>
            )}
            {temMeta && (
              <span className="sub" style={{ display: 'block' }}>
                {Math.round(progresso)}% da vida útil
              </span>
            )}
          </span>
          <span className="direita">
            {r.emUso && r.emUso.kmRodados !== null ? (
              <>
                <span className="figure-sm" style={{ display: 'block' }}>{km(r.emUso.kmRodados)}</span>
                <span className="sub">{mesesTexto(r.emUso.meses)} em uso</span>
              </>
            ) : (
              <span className="sub">{r.emUso ? `${mesesTexto(r.emUso.meses)} em uso` : 'Nenhuma troca'}</span>
            )}
          </span>
          <span className="seta-linha" aria-hidden="true">
            <Icone nome="seta" tamanho={18} />
          </span>
        </span>
        {temMeta && (
          <span
            className="barra"
            data-situacao={progresso >= 100 ? 'vencido' : progresso >= 80 ? 'proximo' : undefined}
            style={{ display: 'block', marginTop: 8 }}
            role="img"
            aria-label={`${progresso}% da vida útil consumida`}
          >
            <i style={{ width: `${Math.min(100, progresso)}%` }} />
          </span>
        )}
      </summary>

      <div className="corpo-peca">
        <p className="sub">{textoVidaUtil(r)}</p>
        {r.duracaoMediaKm !== null && <p className="sub">Durou em média {km(Math.round(r.duracaoMediaKm))}.</p>}
        {trocas.length === 0 ? (
          <p className="sub">Nenhuma troca registrada.</p>
        ) : (
          <ul style={{ marginTop: 8 }}>
            {trocas.map((t) => {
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
      </div>
    </details>
  )
}
