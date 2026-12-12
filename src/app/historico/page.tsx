import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarDespesas } from '../../db/repos/despesas'
import { listarTrocas } from '../../db/repos/trocas'
import { Confirmacao } from '../../components/Confirmacao'
import { EstadoVazio } from '../../components/EstadoVazio'
import { Icone } from '../../components/Icone'
import { iconeCategoria } from '../../components/iconeCategoria'
import {
  formatarData,
  formatarKmPorL,
  formatarLitros,
  formatarMoeda,
  formatarPrecoLitro,
} from '../../lib/formato'
import { FILTROS, lerFiltro, montarHistorico, type RegistroHistorico } from '../../lib/historico'

export const dynamic = 'force-dynamic'

const NOMES_MES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]
const nomeMes = (mes: string) => {
  const [a, m] = mes.split('-')
  const nome = NOMES_MES[Number(m) - 1]
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${a}`
}

const linkEditar = (r: RegistroHistorico) =>
  `/registrar?tipo=${r.tipo === 'troca' ? 'manutencao' : r.tipo}&editar=${r.id}`
const odometro = (r: RegistroHistorico) =>
  r.odometro === null ? null : `${r.odometro.toLocaleString('pt-BR')} km`

export default async function PaginaHistorico({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string; salvo?: string }>
}) {
  const { filtro: filtroUrl, salvo } = await searchParams
  const filtro = lerFiltro(filtroUrl)
  const [abastecimentos, despesas, trocas] = await Promise.all([listarAbastecimentos(), listarDespesas(), listarTrocas()])
  const meses = montarHistorico(abastecimentos, despesas, filtro, trocas)
  const registros = meses.flatMap((m) => m.registros)

  return (
    <>
      <div className="topo">
        <h1 className="title">Histórico</h1>
        <Link href="/ajustes#exportar" className="icone-botao" aria-label="Exportar CSV">
          <Icone nome="baixar" />
        </Link>
      </div>
      <Confirmacao salvo={salvo} />
      <nav className="chips" aria-label="Filtrar registros">
        {FILTROS.map((f) => (
          <Link
            key={f.valor}
            href={f.valor === 'tudo' ? '/historico' : `/historico?filtro=${f.valor}`}
            className="chip"
            aria-current={f.valor === filtro ? 'page' : undefined}
          >
            {f.rotulo}
          </Link>
        ))}
      </nav>

      {registros.length === 0 ? (
        <EstadoVazio
          icone="historico"
          titulo={
            filtro === 'despesas'
              ? 'Nenhuma despesa registrada'
              : filtro === 'abastecimentos'
                ? 'Nenhum abastecimento registrado'
                : filtro === 'manutencao'
                  ? 'Nenhuma manutenção registrada'
                  : 'Nenhum registro ainda'
          }
          texto="Cada abastecimento, despesa e manutenção que você registrar aparece aqui, do mais recente ao mais antigo."
          acao={{
            href:
              filtro === 'despesas'
                ? '/registrar?tipo=despesa'
                : filtro === 'manutencao'
                  ? '/registrar?tipo=manutencao'
                  : '/registrar?tipo=abastecimento',
            rotulo:
              filtro === 'despesas'
                ? 'Registrar despesa'
                : filtro === 'manutencao'
                  ? 'Registrar manutenção'
                  : 'Registrar abastecimento',
          }}
        />
      ) : (
        <>
          <div className="so-celular">
            {meses.map((m) => (
              <section key={m.mes} aria-label={nomeMes(m.mes)}>
                <div className="mes">
                  <span>{nomeMes(m.mes)}</span>
                  <strong>{formatarMoeda(m.total)}</strong>
                </div>
                <div className="cartao" style={{ paddingTop: 4, paddingBottom: 4 }}>
                  <ul>
                    {m.registros.map((r) => (
                      <li key={`${r.tipo}-${r.id}`}>
                        <Link href={linkEditar(r)} className="li">
                          <span className="ico">
                            <Icone
                              nome={
                                r.tipo === 'abastecimento'
                                  ? 'combustivel'
                                  : r.tipo === 'troca' || r.manutencao
                                    ? 'manutencao'
                                    : iconeCategoria(r.categoria)
                              }
                            />
                          </span>
                          <span className="cresce">
                            <span className="titulo">{r.titulo}</span>
                            <span className="sub" style={{ display: 'block' }}>
                              {formatarData(r.data)}
                              {odometro(r) ? ` · ${odometro(r)}` : ''}
                            </span>
                          </span>
                          <span className="direita">
                            <span className="valor" style={{ display: 'block' }}>
                              {r.tipo === 'troca' ? 'Sem valor' : formatarMoeda(r.total)}
                            </span>
                            {r.tipo === 'abastecimento' && (r.parcial || r.kmPorL !== null) && (
                              <span className="sub">
                                {r.parcial ? 'Parcial' : `${formatarKmPorL(r.kmPorL!)} km/L`}
                              </span>
                            )}
                            {r.tipo === 'despesa' && r.parcelas > 1 && (
                              <span className="sub">em {r.parcelas}x</span>
                            )}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ))}
          </div>

          <div className="cartao so-desktop tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col" style={{ textAlign: 'left' }}>Registro</th>
                  <th scope="col">Odômetro</th>
                  <th scope="col">Litros</th>
                  <th scope="col">R$/L</th>
                  <th scope="col">Total</th>
                  <th scope="col">km/L</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => (
                  <tr key={`${r.tipo}-${r.id}`} className="clicavel">
                    <td>
                      <Link href={linkEditar(r)} aria-label={`Editar ${r.titulo} de ${formatarData(r.data)}`}>
                        {formatarData(r.data)}
                      </Link>
                    </td>
                    <td style={{ textAlign: 'left' }}>
                      {r.titulo}
                      {r.tipo === 'troca' && <span className="sub"> · Manutenção</span>}
                      {r.tipo === 'despesa' && (
                        <span className="sub">
                          {' '}· {r.categoria}
                          {r.parcelas > 1 && ` · em ${r.parcelas}x`}
                        </span>
                      )}
                    </td>
                    <td>{r.odometro === null ? '—' : r.odometro.toLocaleString('pt-BR')}</td>
                    <td>{r.tipo === 'abastecimento' ? formatarLitros(r.litros) : '—'}</td>
                    <td>{r.tipo === 'abastecimento' ? formatarPrecoLitro(r.precoLitro) : '—'}</td>
                    <td>{r.tipo === 'troca' ? '—' : formatarMoeda(r.total)}</td>
                    <td>
                      {r.tipo === 'abastecimento'
                        ? r.parcial
                          ? 'Parcial'
                          : r.kmPorL === null
                            ? '—'
                            : formatarKmPorL(r.kmPorL)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
