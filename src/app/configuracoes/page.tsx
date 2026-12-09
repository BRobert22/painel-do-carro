import { listarCategorias } from '../../db/repos/categorias'
import { obterVeiculo } from '../../db/repos/veiculo'
import { FormCategoria } from '../../components/FormCategoria'
import { FormVeiculo } from '../../components/FormVeiculo'
import { desativarCategoriaAction, reativarCategoriaAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function PaginaConfiguracoes() {
  const [v, categorias] = await Promise.all([obterVeiculo(), listarCategorias(true)])
  return (
    <>
      <h1>Veículo</h1>
      <FormVeiculo
        valores={{
          nome: v.nome,
          placa: v.placa ?? '',
          ano: v.ano === null ? '' : String(v.ano),
          odometroInicial: v.odometroInicial === null ? '' : String(v.odometroInicial),
          capacidadeTanqueL: v.capacidadeTanqueL === null ? '' : String(v.capacidadeTanqueL),
        }}
      />

      <h1>Categorias de despesa</h1>
      <FormCategoria />
      <ul className="lista">
        {categorias.map((c) => (
          <li key={c.id} className="item" data-categoria data-ativa={c.ativa}>
            <FormCategoria id={c.id} nome={c.nome} />
            <div className="acoes">
              {c.ativa ? (
                <form action={desativarCategoriaAction.bind(null, c.id)}>
                  <button type="submit" className="perigo">Desativar</button>
                </form>
              ) : (
                <>
                  <span className="selo">Inativa</span>
                  <form action={reativarCategoriaAction.bind(null, c.id)}>
                    <button type="submit" className="secundario">Reativar</button>
                  </form>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <h1>Exportar dados</h1>
      <ul className="lista">
        <li className="item">
          <a href="/api/exportar/abastecimentos" download>Exportar abastecimentos</a>
        </li>
        <li className="item">
          <a href="/api/exportar/despesas" download>Exportar despesas</a>
        </li>
      </ul>
    </>
  )
}
