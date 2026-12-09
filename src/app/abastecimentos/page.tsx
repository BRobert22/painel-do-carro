import Link from 'next/link'
import { listarAbastecimentos } from '../../db/repos/abastecimentos'
import { calcularIntervalos } from '../../domain/consumo'
import { FormAbastecimento } from '../../components/FormAbastecimento'
import {
  formatarData,
  formatarKmPorL,
  formatarLitros,
  formatarMoeda,
  formatarPrecoLitro,
  hojeSaoPaulo,
} from '../../lib/formato'
import { removerAbastecimento } from './actions'
import { BotaoExcluir } from '../../components/BotaoExcluir'

export const dynamic = 'force-dynamic'

const ROTULO_TIPO = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
} as const

export default async function PaginaAbastecimentos({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string }>
}) {
  const { editar } = await searchParams
  const todos = await listarAbastecimentos()
  const intervalos = new Map(calcularIntervalos(todos).map((i) => [i.fim.id, i]))
  const lista = [...todos].reverse()
  const editando = editar ? todos.find((a) => a.id === Number(editar)) : undefined

  return (
    <>
      <h1>{editando ? 'Editar abastecimento' : 'Novo abastecimento'}</h1>
      <FormAbastecimento
        key={editando?.id ?? 'novo'}
        valores={
          editando
            ? {
                id: editando.id,
                data: editando.data,
                odometro: editando.odometro,
                litros: editando.litros,
                valorPago: editando.valorPago,
                tipo: editando.tipo,
                tanqueCheio: editando.tanqueCheio,
                precoTabela: editando.precoTabela,
              }
            : { data: hojeSaoPaulo(), tanqueCheio: true }
        }
      />
      {editando && <p><Link href="/abastecimentos">Cancelar edição</Link></p>}

      <h1>Abastecimentos</h1>
      {lista.length === 0 ? (
        <p className="vazio">Nenhum abastecimento ainda</p>
      ) : (
        <ul className="lista">
          {lista.map((a) => {
            const i = intervalos.get(a.id)
            return (
              <li key={a.id} className="item" data-abastecimento>
                <div className="linha">
                  <strong>{formatarData(a.data)}</strong>
                  <span>{a.odometro.toLocaleString('pt-BR')} km</span>
                </div>
                <div className="linha">
                  <span>{formatarLitros(a.litros)} L · {ROTULO_TIPO[a.tipo]}</span>
                  <span>{formatarMoeda(a.valorPago)} · {formatarPrecoLitro(a.valorPago / a.litros)}/L</span>
                </div>
                {i && (
                  <div className="linha">
                    <span>{formatarKmPorL(i.kmPorL)} km/L</span>
                    <span className="selo">{i.classificacao}</span>
                  </div>
                )}
                <div className="acoes">
                  <Link href={`/abastecimentos?editar=${a.id}`}>Editar</Link>
                  <BotaoExcluir
                    acao={removerAbastecimento.bind(null, a.id)}
                    descricao={`o abastecimento de ${a.data}`}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
