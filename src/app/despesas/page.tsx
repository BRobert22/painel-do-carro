import Link from 'next/link'
import { listarCategorias } from '../../db/repos/categorias'
import { listarDespesas } from '../../db/repos/despesas'
import { FormDespesa } from '../../components/FormDespesa'
import { formatarData, formatarMoeda, hojeSaoPaulo } from '../../lib/formato'
import { removerDespesa } from './actions'
import { BotaoExcluir } from '../../components/BotaoExcluir'

export const dynamic = 'force-dynamic'

export default async function PaginaDespesas({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string; categoria?: string }>
}) {
  const { editar, categoria } = await searchParams
  const [todas, ativas] = await Promise.all([listarDespesas(), listarCategorias()])
  const editando = editar ? todas.find((d) => d.id === Number(editar)) : undefined
  const filtro = categoria ? Number(categoria) : null
  const lista = filtro ? todas.filter((d) => d.categoriaId === filtro) : todas
  const total = lista.reduce((s, d) => s + d.valor, 0)

  // Categorias do formulário: só as ativas, mais a atual da despesa em edição (mesmo inativa).
  const opcoes = ativas.map((c) => ({ id: c.id, nome: c.nome }))
  if (editando && !opcoes.some((c) => c.id === editando.categoriaId)) {
    opcoes.push({ id: editando.categoriaId, nome: editando.categoria })
  }
  // Filtro: categorias ativas e as que têm despesas lançadas.
  const opcoesFiltro = [...ativas.map((c) => ({ id: c.id, nome: c.nome }))]
  for (const d of todas) {
    if (!opcoesFiltro.some((c) => c.id === d.categoriaId)) {
      opcoesFiltro.push({ id: d.categoriaId, nome: d.categoria })
    }
  }
  opcoesFiltro.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

  return (
    <>
      <h1>{editando ? 'Editar despesa' : 'Nova despesa'}</h1>
      <FormDespesa
        key={editando?.id ?? 'novo'}
        categorias={opcoes}
        valores={
          editando
            ? {
                id: String(editando.id),
                data: editando.data,
                categoriaId: String(editando.categoriaId),
                descricao: editando.descricao,
                valor: String(editando.valor),
                odometro: editando.odometro === null ? '' : String(editando.odometro),
                fornecedor: editando.fornecedor ?? '',
              }
            : { id: '', data: hojeSaoPaulo(), categoriaId: '', descricao: '', valor: '', odometro: '', fornecedor: '' }
        }
      />
      {editando && <p><Link href="/despesas">Cancelar edição</Link></p>}

      <h1>Despesas</h1>
      <form method="get" action="/despesas" className="form filtro">
        <label>Filtrar por categoria
          <select name="categoria" defaultValue={filtro ? String(filtro) : ''}>
            <option value="">Todas</option>
            {opcoesFiltro.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <button type="submit" className="secundario">Filtrar</button>
      </form>
      {lista.length === 0 ? (
        <p className="vazio">Nenhuma despesa{filtro ? ' nesta categoria' : ' ainda'}</p>
      ) : (
        <>
          <p data-total>Total: <strong>{formatarMoeda(total)}</strong></p>
          <ul className="lista">
            {lista.map((d) => (
              <li key={d.id} className="item" data-despesa>
                <div className="linha">
                  <strong>{formatarData(d.data)}</strong>
                  <span>{formatarMoeda(d.valor)}</span>
                </div>
                <div className="linha">
                  <span>{d.descricao}</span>
                  <span className="selo">{d.categoria}</span>
                </div>
                {(d.fornecedor || d.odometro !== null) && (
                  <div className="linha">
                    <span>{d.fornecedor ?? ''}</span>
                    <span>{d.odometro !== null ? `${d.odometro.toLocaleString('pt-BR')} km` : ''}</span>
                  </div>
                )}
                <div className="acoes">
                  <Link href={`/despesas?editar=${d.id}`}>Editar</Link>
                  <BotaoExcluir
                    acao={removerDespesa.bind(null, d.id)}
                    descricao={`a despesa "${d.descricao}"`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
