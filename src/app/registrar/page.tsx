import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarCategorias } from '../../db/repos/categorias'
import { listarDespesas } from '../../db/repos/despesas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { odometroAtual } from '../../domain/odometro'
import { FormAbastecimento } from '../../components/FormAbastecimento'
import { FormDespesa } from '../../components/FormDespesa'
import { FormVencimento } from '../../components/FormVencimento'
import { BotaoExcluir } from '../../components/BotaoExcluir'
import { Icone } from '../../components/Icone'
import { baseDoTanque } from '../../lib/abastecimento-resultado'
import { hojeSaoPaulo } from '../../lib/formato'
import { removerDespesa } from '../historico/actions'
import { COOKIE_TIPO } from '../../lib/tipo-registro'
import { removerAbastecimento } from './actions'

export const dynamic = 'force-dynamic'

type Tipo = 'abastecimento' | 'despesa' | 'vencimento'
const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'abastecimento', rotulo: 'Abastecimento' },
  { valor: 'despesa', rotulo: 'Despesa' },
  { valor: 'vencimento', rotulo: 'Vencimento' },
]
const ehTipo = (v: unknown): v is Tipo => v === 'abastecimento' || v === 'despesa' || v === 'vencimento'

export default async function PaginaRegistrar({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; editar?: string }>
}) {
  const { tipo: tipoUrl, editar } = await searchParams
  const lembrado = (await cookies()).get(COOKIE_TIPO)?.value
  const editarId = editar ? Number(editar) : null
  // Editar fixa o tipo; senão vale o da URL, o último usado ou abastecimento.
  const tipo: Tipo = ehTipo(tipoUrl) ? tipoUrl : ehTipo(lembrado) && !editarId ? lembrado : 'abastecimento'
  const hoje = hojeSaoPaulo()

  const [abastecimentos, despesas, veiculo] = await Promise.all([
    listarAbastecimentos(),
    listarDespesas(),
    obterVeiculo(),
  ])
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial)
  const ordenados = [...abastecimentos].sort(
    (a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro,
  )
  const ultimoAb = ordenados.length > 0 ? ordenados[ordenados.length - 1] : null

  let corpo
  let titulo = 'Registrar'

  if (tipo === 'abastecimento') {
    const editando = editarId ? abastecimentos.find((a) => a.id === editarId) : undefined
    if (editarId && !editando) notFound()
    if (editando) titulo = 'Editar abastecimento'
    corpo = (
      <>
        <FormAbastecimento
          key={editando?.id ?? 'novo'}
          hoje={hoje}
          ultimo={ultimoAb ? { odometro: ultimoAb.odometro, data: ultimoAb.data } : null}
          referencia={odometro}
          ultimoTipo={ultimoAb?.tipo ?? 'gasolina_comum'}
          base={baseDoTanque(abastecimentos)}
          editando={
            editando
              ? {
                  id: editando.id,
                  data: editando.data,
                  odometro: editando.odometro,
                  litros: editando.litros,
                  valorPago: editando.valorPago,
                  tipo: editando.tipo,
                  tanqueCheio: editando.tanqueCheio,
                }
              : undefined
          }
        />
        {editando && (
          <BotaoExcluir
            acao={removerAbastecimento.bind(null, editando.id)}
            descricao={`o abastecimento de ${editando.data.split('-').reverse().join('/')}`}
          />
        )}
      </>
    )
  } else if (tipo === 'despesa') {
    const ativas = await listarCategorias()
    const editando = editarId ? despesas.find((d) => d.id === editarId) : undefined
    if (editarId && !editando) notFound()
    if (editando) titulo = 'Editar despesa'
    const opcoes = ativas.map((c) => ({ id: c.id, nome: c.nome }))
    if (editando && !opcoes.some((c) => c.id === editando.categoriaId)) {
      opcoes.push({ id: editando.categoriaId, nome: editando.categoria })
    }
    corpo = (
      <>
        <FormDespesa
          key={editando?.id ?? 'novo'}
          categorias={opcoes}
          ultimoOdometro={odometro}
          editando={Boolean(editando)}
          valores={
            editando
              ? {
                  id: String(editando.id),
                  data: editando.data,
                  categoriaId: String(editando.categoriaId),
                  descricao: editando.descricao,
                  valor: String(editando.valor).replace('.', ','),
                  odometro: editando.odometro === null ? '' : String(editando.odometro),
                  fornecedor: editando.fornecedor ?? '',
                  parcelas: String(editando.parcelas),
                }
              : { id: '', data: hoje, categoriaId: String(despesas[0]?.categoriaId ?? ''), descricao: '', valor: '', odometro: '', fornecedor: '', parcelas: '1' }
          }
        />
        {editando && (
          <BotaoExcluir
            acao={removerDespesa.bind(null, editando.id)}
            descricao={`a despesa "${editando.descricao}"`}
          />
        )}
      </>
    )
  } else {
    const categorias = await listarCategorias()
    corpo = (
      <FormVencimento
        categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))}
        odometroAtual={odometro}
        valores={{
          descricao: '', categoriaId: '', dataAlvo: '', odometroAlvo: '', recorrente: false,
          intervaloMeses: '', intervaloKm: '', valorEstimado: '',
        }}
      />
    )
  }

  return (
    <>
      <div className="topo">
        <h1 className="title">{titulo}</h1>
        <Link href={editarId ? '/historico' : '/'} className="icone-botao" aria-label="Fechar">
          <Icone nome="fechar" />
        </Link>
      </div>
      {!editarId && (
        <div className="seg" role="tablist" aria-label="Tipo de registro">
          {TIPOS.map((t) => (
            <Link
              key={t.valor}
              href={`/registrar?tipo=${t.valor}`}
              aria-current={t.valor === tipo ? 'page' : undefined}
              replace
            >
              {t.rotulo}
            </Link>
          ))}
        </div>
      )}
      {corpo}
    </>
  )
}
