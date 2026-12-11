import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarCategorias } from '../../db/repos/categorias'
import { listarDespesas } from '../../db/repos/despesas'
import { listarPecas } from '../../db/repos/pecas'
import { listarTrocas } from '../../db/repos/trocas'
import { trocaDaDespesa } from '../../lib/pecas-view'
import { obterVeiculo } from '../../db/repos/veiculo'
import { odometroAtual } from '../../domain/odometro'
import { FormAbastecimento } from '../../components/FormAbastecimento'
import { FormDespesa } from '../../components/FormDespesa'
import { FormTroca } from '../../components/FormTroca'
import { FormVencimento } from '../../components/FormVencimento'
import { BotaoExcluir } from '../../components/BotaoExcluir'
import { Icone } from '../../components/Icone'
import { baseDoTanque } from '../../lib/abastecimento-resultado'
import { hojeSaoPaulo } from '../../lib/formato'
import { removerDespesa } from '../historico/actions'
import { COOKIE_TIPO } from '../../lib/tipo-registro'
import { removerAbastecimento, removerTroca } from './actions'

export const dynamic = 'force-dynamic'

type Tipo = 'abastecimento' | 'despesa' | 'vencimento' | 'troca'
const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'abastecimento', rotulo: 'Abastecimento' },
  { valor: 'despesa', rotulo: 'Despesa' },
  { valor: 'troca', rotulo: 'Troca' },
  { valor: 'vencimento', rotulo: 'Vencimento' },
]
const ehTipo = (v: unknown): v is Tipo => v === 'abastecimento' || v === 'despesa' || v === 'vencimento' || v === 'troca'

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

  const [abastecimentos, despesas, veiculo, trocas] = await Promise.all([
    listarAbastecimentos(),
    listarDespesas(),
    obterVeiculo(),
    listarTrocas(),
  ])
  const odometro = odometroAtual(abastecimentos, despesas, veiculo.odometroInicial, trocas)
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
    // Despesa criada por uma troca se edita pela troca, para os dois não divergirem.
    const trocaId = editando ? trocaDaDespesa(trocas, editando.id) : null
    if (trocaId !== null) redirect(`/registrar?tipo=troca&editar=${trocaId}`)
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
                  parcelas: editando.parcelas > 1 ? String(editando.parcelas) : '',
                }
              : { id: '', data: hoje, categoriaId: String(despesas[0]?.categoriaId ?? ''), descricao: '', valor: '', odometro: '', fornecedor: '', parcelas: '' }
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
  } else if (tipo === 'troca') {
    const ativas = await listarPecas()
    const editando = editarId ? trocas.find((t) => t.id === editarId) : undefined
    if (editarId && !editando) notFound()
    if (editando) titulo = 'Editar troca'
    const rotuloVida = (km: number | null, meses: number | null) =>
      [km !== null ? `${km.toLocaleString('pt-BR')} km` : null, meses !== null ? `${meses} meses` : null]
        .filter(Boolean)
        .join(' ou ') || null
    const opcoes = ativas.map((p) => ({ id: p.id, nome: p.nome, vidaUtil: rotuloVida(p.vidaUtilKm, p.vidaUtilMeses) }))
    if (editando && !opcoes.some((p) => p.id === editando.pecaId)) {
      opcoes.push({ id: editando.pecaId, nome: editando.peca, vidaUtil: null })
    }
    corpo = (
      <>
        <FormTroca
          key={editando?.id ?? 'novo'}
          pecas={opcoes}
          ultimoOdometro={odometro}
          editando={Boolean(editando)}
          valores={
            editando
              ? {
                  id: String(editando.id),
                  pecaId: String(editando.pecaId),
                  data: editando.data,
                  odometro: String(editando.odometro),
                  valor: editando.valor === null ? '' : String(editando.valor).replace('.', ','),
                  observacao: editando.observacao ?? '',
                }
              : { id: '', pecaId: '', data: hoje, odometro: '', valor: '', observacao: '' }
          }
        />
        {editando && (
          <BotaoExcluir
            acao={removerTroca.bind(null, editando.id)}
            descricao={`a troca de ${editando.peca} de ${editando.data.split('-').reverse().join('/')}`}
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
