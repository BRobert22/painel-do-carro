import Link from 'next/link'
import { listarAbastecimentos } from '../db/repos/abastecimentos'
import { listarDespesas } from '../db/repos/despesas'
import { listarPecas } from '../db/repos/pecas'
import { listarTrocas } from '../db/repos/trocas'
import { obterVeiculo } from '../db/repos/veiculo'
import { listarVencimentosAbertos } from '../db/repos/vencimentos'
import { EstadoVazio } from '../components/EstadoVazio'
import { FaixaAtencao } from '../components/FaixaAtencao'
import { FormPrimeiroUso } from '../components/FormPrimeiroUso'
import { Icone } from '../components/Icone'
import { formatarData, formatarKmPorL, formatarMoeda, formatarPrecoLitro, hojeSaoPaulo } from '../lib/formato'
import { ROTULO_COMBUSTIVEL } from '../lib/historico'
import { odometroAtual } from '../domain/odometro'
import { montarInicio } from '../lib/inicio'
import { itensAtencao, montarPecas } from '../lib/pecas-view'

export const dynamic = 'force-dynamic'

export default async function Inicio() {
  const [veiculo, abastecimentos, despesas, vencimentos, pecas, trocas] = await Promise.all([
    obterVeiculo(),
    listarAbastecimentos(),
    listarDespesas(),
    listarVencimentosAbertos(),
    listarPecas(true),
    listarTrocas(),
  ])
  const hoje = hojeSaoPaulo()
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial, trocas)
  const atencao = itensAtencao(montarPecas(pecas, trocas, hoje, odometro), vencimentos, hoje, odometro)
  const i = montarInicio(abastecimentos, despesas, vencimentos, hoje, veiculo.odometroInicial)
  const primeiroUso = abastecimentos.length === 0 && despesas.length === 0 && veiculo.odometroInicial === null

  const topo = (
    <div className="topo">
      <div>
        <h1 className="title">{veiculo.nome}</h1>
        <p className="sub">
          {veiculo.placa ? `Placa ${veiculo.placa} · ` : ''}
          {formatarData(hoje)}
        </p>
      </div>
      <span className="linha so-celular">
        <Link href="/ajustes" className="icone-botao" aria-label="Ajustes">
          <Icone nome="ajustes" />
        </Link>
      </span>
    </div>
  )

  if (primeiroUso) {
    return (
      <>
        {topo}
        <FormPrimeiroUso
          valores={{
            nome: veiculo.nome === 'Meu carro' ? '' : veiculo.nome,
            placa: veiculo.placa ?? '',
            ano: veiculo.ano === null ? '' : String(veiculo.ano),
            odometroInicial: '',
            capacidadeTanqueL: veiculo.capacidadeTanqueL === null ? '' : String(veiculo.capacidadeTanqueL),
          }}
        />
      </>
    )
  }

  return (
    <>
      {topo}
      <div className="grade dois-um">
        <div className="grade">
          <section className="cartao" aria-labelledby="consumo">
            <h2 id="consumo" className="rotulo" style={{ fontWeight: 400 }}>
              Consumo médio, últimos 5 tanques cheios
            </h2>
            {i.consumoMedio === null ? (
              <>
                <div className="numero-linha">
                  <span className="figure-xl falta">—</span>
                </div>
                <div className="barra" style={{ margin: '12px 0 8px' }} aria-hidden="true">
                  <i style={{ width: `${((2 - i.faltamTanquesCheios) / 2) * 100}%` }} />
                </div>
                <p className="sub">
                  {i.faltamTanquesCheios > 0
                    ? `Falta ${i.faltamTanquesCheios} ${i.faltamTanquesCheios === 1 ? 'tanque cheio' : 'tanques cheios'}. `
                    : ''}
                  Dados insuficientes: o consumo é calculado entre dois tanques cheios.
                </p>
              </>
            ) : (
              <>
                <div className="numero-linha">
                  <span className="figure-xl acento">{formatarKmPorL(i.consumoMedio)}</span>
                  <span className="unidade">km/L</span>
                </div>
                {i.comparacao && (
                  <p className="status" data-situacao={i.comparacao.direcao === 'abaixo' ? 'proximo' : 'ok'}>
                    {i.comparacao.direcao === 'igual'
                      ? 'Igual à média de 12 meses'
                      : `${formatarKmPorL(i.comparacao.diferenca)} ${i.comparacao.direcao} da média de 12 meses`}
                  </p>
                )}
              </>
            )}
          </section>

          <div className="duas">
            <section className="cartao">
              <div className="rotulo">Odômetro</div>
              {i.odometro === null ? (
                <span className="figure-md falta">—</span>
              ) : (
                <div className="numero-linha">
                  <span className="figure-md">{i.odometro.toLocaleString('pt-BR')}</span>
                  <span className="unidade">km</span>
                </div>
              )}
            </section>
            <section className="cartao">
              <div className="rotulo">Custo por km</div>
              {i.custoPorKm === null ? (
                <span className="figure-md falta">—</span>
              ) : (
                <div className="numero-linha">
                  <span className="figure-md">{formatarMoeda(i.custoPorKm)}</span>
                  <span className="unidade">/ km</span>
                </div>
              )}
            </section>
          </div>
        </div>

        <div className="grade">
          {atencao.length > 0 ? (
            <FaixaAtencao itens={atencao} limite={4} />
          ) : (
          <section className="cartao" aria-labelledby="venc">
            <div className="cartao-titulo">
              <h2 id="venc">Vencimentos</h2>
              <Link href="/vencimentos" className="legenda">Ver todos</Link>
            </div>
            {i.vencimentos.length === 0 ? (
              <p className="sub">Nenhum vencimento em aberto. Cadastre um para acompanhar prazos e quilometragem.</p>
            ) : (
              <ul>
                {i.vencimentos.map((v) => (
                  <li key={v.id} className="li">
                    <div className="cresce">
                      <div className="titulo">{v.descricao}</div>
                      <div className="sub">{v.falta}</div>
                    </div>
                    <span className="status" data-situacao={v.situacao}>
                      {v.situacao === 'vencido' ? 'Atrasado' : v.situacao === 'proximo' ? 'Vence em breve' : 'Em dia'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          )}

          <section className="cartao" aria-labelledby="ultimo">
            <div className="cartao-titulo">
              <h2 id="ultimo">Último abastecimento</h2>
              {i.ultimo && <span className="sub">{formatarData(i.ultimo.data)}</span>}
            </div>
            {i.ultimo === null ? (
              <EstadoVazio
                icone="combustivel"
                titulo="Nenhum abastecimento registrado"
                texto="Registre o primeiro para começar a acompanhar o consumo."
                acao={{ href: '/registrar', rotulo: 'Registrar abastecimento' }}
              />
            ) : (
              <div className="linha entre" data-ultimo-abastecimento>
                <div>
                  <div className="titulo headline">{ROTULO_COMBUSTIVEL[i.ultimo.tipo]}</div>
                  <div className="sub">
                    {i.ultimo.litros.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 3 })} L ·{' '}
                    {formatarPrecoLitro(i.ultimo.valorPago / i.ultimo.litros)} / L ·{' '}
                    {i.ultimo.odometro.toLocaleString('pt-BR')} km
                  </div>
                </div>
                <span className="figure-sm">{formatarMoeda(i.ultimo.valorPago)}</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
