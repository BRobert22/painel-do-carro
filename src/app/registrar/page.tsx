import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { listarCategorias } from '../../db/repos/categorias'
import { listarDespesas } from '../../db/repos/despesas'
import { listarPecas } from '../../db/repos/pecas'
import { normalizarNome } from '../../domain/catalogo-pecas'
import { listarTrocas } from '../../db/repos/trocas'
import { trocaDaDespesa } from '../../lib/pecas-view'
import { obterVeiculo } from '../../db/repos/veiculo'
import { odometroAtual } from '../../domain/odometro'
import { FormAbastecimento } from '../../components/FormAbastecimento'
import { FormDespesa } from '../../components/FormDespesa'
import { FormManutencao } from '../../components/FormManutencao'
import { FormVencimento } from '../../components/FormVencimento'
import { BotaoExcluir } from '../../components/BotaoExcluir'
import { Icone } from '../../components/Icone'
import { baseDoTanque } from '../../lib/abastecimento-resultado'
import { hojeSaoPaulo } from '../../lib/formato'
import { removerDespesa } from '../historico/actions'
import { COOKIE_TIPO } from '../../lib/tipo-registro'
import { removerAbastecimento, removerTroca } from './actions'

export const dynamic = 'force-dynamic'

type Tipo = 'abastecimento' | 'despesa' | 'vencimento' | 'manutencao'
const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'abastecimento', rotulo: 'Abastecimento' },
  { valor: 'despesa', rotulo: 'Despesa' },
  { valor: 'manutencao', rotulo: 'Manutenção' },
  { valor: 'vencimento', rotulo: 'Vencimento' },
]
// 'troca' era o nome antigo do tipo: links e cookies guardados continuam valendo.
const ehTipo = (v: unknown): v is Tipo =>
  v === 'abastecimento' || v === 'despesa' || v === 'vencimento' || v === 'manutencao'
const tipoDe = (v: string | undefined): string | undefined => (v === 'troca' ? 'manutencao' : v)

export default async function PaginaRegistrar({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; editar?: string }>
}) {
  const { tipo: tipoBruto, editar } = await searchParams
  const tipoUrl = tipoDe(tipoBruto)
  const lembrado = tipoDe((await cookies()).get(COOKIE_TIPO)?.value)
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
    if (trocaId !== null) redirect(`/registrar?tipo=manutencao&editar=${trocaId}`)
    if (editando) titulo = 'Editar despesa'
    // Manutenção se lança pelo tipo próprio (com ou sem peça); ao editar, a categoria da despesa continua.
    const opcoes = ativas
      .filter((c) => editando?.categoriaId === c.id || normalizarNome(c.nome) !== 'manutencao')
      .map((c) => ({ id: c.id, nome: c.nome }))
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
  } else if (tipo === 'manutencao') {
    const ativas = await listarPecas()
    const editando = editarId ? trocas.find((t) => t.id === editarId) : undefined
    if (editarId && !editando) notFound()
    if (editando) titulo = 'Editar manutenção'
    const pecas = ativas.map((p) => ({ id: p.id, nome: p.nome, grupo: p.grupo, vidaUtilKm: p.vidaUtilKm, vidaUtilMeses: p.vidaUtilMeses }))
    if (editando && !pecas.some((p) => p.id === editando.pecaId)) {
      pecas.push({ id: editando.pecaId, nome: editando.peca, grupo: null, vidaUtilKm: null, vidaUtilMeses: null })
    }
    const despesaLigada = editando?.despesaId != null ? despesas.find((d) => d.id === editando.despesaId) : undefined
    corpo = (
      <>
        <FormManutencao
          key={editando?.id ?? 'novo'}
          pecas={pecas}
          abastecimentos={abastecimentos.map((a) => ({ data: a.data, odometro: a.odometro }))}
          ultimoOdometro={odometro}
          editando={Boolean(editando)}
          valores={
            editando
              ? {
                  id: String(editando.id),
                  pecaId: String(editando.pecaId),
                  pecaNome: '',
                  data: editando.data,
                  odometro: String(editando.odometro),
                  odometroEstimado: editando.odometroEstimado ?? false,
                  valor: editando.valor === null ? '' : String(editando.valor).replace('.', ','),
                  parcelas: despesaLigada && despesaLigada.parcelas > 1 ? String(despesaLigada.parcelas) : '',
                  observacao: editando.observacao ?? '',
                  codigo: editando.codigo ?? '',
                }
              : { id: '', pecaId: '', pecaNome: '', data: hoje, odometro: '', odometroEstimado: false, valor: '', parcelas: '', observacao: '', codigo: '' }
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
        <Link
          href={editarId ? (tipo === 'manutencao' ? '/pecas' : '/historico') : '/'}
          className="icone-botao"
          aria-label="Fechar"
        >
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
