import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarCategorias } from '../../db/repos/categorias'
import { listarDespesas } from '../../db/repos/despesas'
import { listarPecas } from '../../db/repos/pecas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { Aparencia } from '../../components/Aparencia'
import { Exportar } from '../../components/Exportar'
import { FormCategoria } from '../../components/FormCategoria'
import { FormPeca } from '../../components/FormPeca'
import { FormVeiculo } from '../../components/FormVeiculo'
import { hojeSaoPaulo } from '../../lib/formato'
import { intervaloDoPeriodo, type Periodo } from '../../lib/periodo'
import {
  desativarCategoriaAction,
  desativarPecaAction,
  reativarCategoriaAction,
  reativarPecaAction,
} from './actions'

export const dynamic = 'force-dynamic'

const PERIODOS: Periodo[] = ['12m', 'ano', 'tudo']

export default async function PaginaAjustes() {
  const [v, categorias, pecas, abastecimentos, despesas, vencimentos] = await Promise.all([
    obterVeiculo(),
    listarCategorias(true),
    listarPecas(true),
    listarAbastecimentos(),
    listarDespesas(),
    listarVencimentosAbertos(),
  ])
  const hoje = hojeSaoPaulo()
  const contar = (datas: string[]) =>
    Object.fromEntries(
      PERIODOS.map((p) => {
        const { inicio, fim } = intervaloDoPeriodo(p, hoje)
        return [p, datas.filter((d) => d >= inicio && d <= fim).length]
      }),
    ) as Record<Periodo, number>
  const todosVencimentos = { '12m': vencimentos.length, ano: vencimentos.length, tudo: vencimentos.length }

  return (
    <>
      <div className="topo">
        <h1 className="title">Ajustes</h1>
      </div>
      <div className="grade dois-um">
        <div className="grade">
          <section className="secao" aria-labelledby="aparencia">
            <h2 id="aparencia">Aparência</h2>
            <Aparencia />
          </section>

          <section className="secao" aria-labelledby="veiculo">
            <h2 id="veiculo">Veículo</h2>
            <FormVeiculo
              valores={{
                nome: v.nome,
                placa: v.placa ?? '',
                ano: v.ano === null ? '' : String(v.ano),
                odometroInicial: v.odometroInicial === null ? '' : String(v.odometroInicial),
                capacidadeTanqueL: v.capacidadeTanqueL === null ? '' : String(v.capacidadeTanqueL),
              }}
            />
          </section>
        </div>

        <div className="grade">
          <section className="secao" id="exportar" aria-labelledby="exportar-titulo">
            <h2 id="exportar-titulo">Exportar</h2>
            <Exportar
              linhas={{
                abastecimentos: contar(abastecimentos.map((a) => a.data)),
                despesas: contar(despesas.map((d) => d.data)),
                vencimentos: todosVencimentos,
              }}
            />
          </section>

          <section className="secao" aria-labelledby="categorias">
            <h2 id="categorias">Categorias de despesa</h2>
            <div className="cartao formulario">
              <FormCategoria />
              <ul>
                {categorias.map((c) => (
                  <li key={c.id} className="li" data-categoria data-ativa={c.ativa} style={{ alignItems: 'flex-start' }}>
                    <div className="cresce">
                      <FormCategoria id={c.id} nome={c.nome} />
                    </div>
                    {c.ativa ? (
                      <form action={desativarCategoriaAction.bind(null, c.id)}>
                        <button type="submit" className="btn q sm">Desativar</button>
                      </form>
                    ) : (
                      <>
                        <span className="status" data-situacao="proximo">Inativa</span>
                        <form action={reativarCategoriaAction.bind(null, c.id)}>
                          <button type="submit" className="btn q sm">Reativar</button>
                        </form>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="secao" aria-labelledby="pecas">
            <h2 id="pecas">Peças</h2>
            <div className="cartao formulario">
              <FormPeca />
              <ul>
                {pecas.map((p) => (
                  <li key={p.id} className="li" data-peca data-ativa={p.ativa} style={{ alignItems: 'flex-start' }}>
                    <div className="cresce">
                      <FormPeca peca={p} />
                    </div>
                    {p.ativa ? (
                      <form action={desativarPecaAction.bind(null, p.id)}>
                        <button type="submit" className="btn q sm">Desativar</button>
                      </form>
                    ) : (
                      <>
                        <span className="status" data-situacao="proximo">Inativa</span>
                        <form action={reativarPecaAction.bind(null, p.id)}>
                          <button type="submit" className="btn q sm">Reativar</button>
                        </form>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
