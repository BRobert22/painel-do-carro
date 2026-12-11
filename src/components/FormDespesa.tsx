'use client'

import { useActionState, useState } from 'react'
import { salvarDespesa } from '../app/registrar/actions'
import type { EstadoDespesa, ValoresDespesa } from '../lib/despesa-form'
import { calcularParcelas } from '../domain/parcelas'
import { formatarMoeda } from '../lib/formato'
import { regraProxima } from '../lib/proxima'
import { Campo, Erros } from './campos'

export interface OpcaoCategoria {
  id: number
  nome: string
}

const inicial: EstadoDespesa = { erros: [] }

export function FormDespesa({
  valores,
  categorias,
  ultimoOdometro,
  editando,
}: {
  valores: ValoresDespesa
  categorias: OpcaoCategoria[]
  ultimoOdometro: number | null
  editando: boolean
}) {
  const [estado, acao, pendente] = useActionState(salvarDespesa, inicial)
  const v = estado.valores ?? valores
  const [categoriaId, setCategoriaId] = useState(v.categoriaId || String(categorias[0]?.id ?? ''))
  const [valor, setValor] = useState(v.valor)
  const [descricao, setDescricao] = useState(v.descricao)
  const [odometro, setOdometro] = useState(
    v.odometro || (editando || ultimoOdometro === null ? '' : String(ultimoOdometro)),
  )
  const [parcelas, setParcelas] = useState(v.parcelas)
  const [agendar, setAgendar] = useState(true)

  const categoria = categorias.find((c) => String(c.id) === categoriaId)
  const regra = !editando && categoria ? regraProxima(categoria.nome) : null
  const numeroParcelas = Number(parcelas) || 1
  const totalNumero = Number(valor.replace(',', '.'))
  let resumoParcelas: string | null = null
  if (numeroParcelas > 1 && numeroParcelas <= 60 && totalNumero > 0) {
    const [primeira, segunda] = calcularParcelas({ data: '2000-01-01', valor: totalNumero, parcelas: numeroParcelas })
    resumoParcelas =
      primeira.valor === segunda.valor
        ? `${numeroParcelas}x de ${formatarMoeda(primeira.valor)}`
        : `1ª de ${formatarMoeda(primeira.valor)} e ${numeroParcelas - 1}x de ${formatarMoeda(segunda.valor)}`
  }
  const pronto = categoriaId !== '' && Number(valor.replace(',', '.')) > 0 && descricao.trim() !== ''

  return (
    <form action={acao} className="registro">
      {v.id !== '' && <input type="hidden" name="id" value={v.id} />}
      <div className="campos">
        <div className="campo">
          <span className="rotulo">Categoria</span>
          <div className="chips" role="radiogroup" aria-label="Categoria">
            {categorias.map((c) => (
              <label key={c.id} className="chip">
                <input
                  type="radio"
                  name="categoriaId"
                  value={c.id}
                  checked={categoriaId === String(c.id)}
                  onChange={() => setCategoriaId(String(c.id))}
                />
                {c.nome}
              </label>
            ))}
          </div>
        </div>

        <Campo rotulo={numeroParcelas > 1 ? 'Valor total' : 'Valor'}>
          <span className="entrada grande">
            <span className="u">R$</span>
            <input
              name="valor"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              autoFocus
              required
            />
          </span>
        </Campo>

        <Campo
          rotulo="Parcelas"
          ajuda={resumoParcelas ? `${resumoParcelas}, uma por mês a partir da data` : '1 = à vista'}
        >
          <span className="entrada">
            <input
              name="parcelas"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1"
              value={parcelas}
              onChange={(e) => setParcelas(e.target.value.replace(/\D/g, ''))}
            />
            <span className="u">x</span>
          </span>
        </Campo>

        <Campo rotulo="Descrição">
          <span className="entrada">
            <input
              type="text"
              name="descricao"
              placeholder="Ex.: troca de óleo e filtro"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              required
            />
          </span>
        </Campo>

        <Campo rotulo="Data">
          <span className="entrada">
            <input type="date" name="data" defaultValue={v.data} required />
          </span>
        </Campo>

        <Campo
          rotulo="Odômetro (opcional)"
          ajuda={ultimoOdometro !== null ? `Último valor: ${ultimoOdometro.toLocaleString('pt-BR')} km` : undefined}
        >
          <span className="entrada">
            <input
              name="odometro"
              inputMode="numeric"
              autoComplete="off"
              placeholder={ultimoOdometro !== null ? ultimoOdometro.toLocaleString('pt-BR') : '0'}
              value={odometro}
              onChange={(e) => setOdometro(e.target.value.replace(/\D/g, ''))}
            />
            <span className="u">km</span>
          </span>
        </Campo>

        {regra && (
          <label className="interruptor">
            <span className="texto">
              <span className="titulo headline">Agendar a próxima</span>
              <span className="ajuda">Cria o vencimento em {regra.texto}.</span>
            </span>
            <input
              type="checkbox"
              name="agendar"
              checked={agendar}
              onChange={(e) => setAgendar(e.target.checked)}
            />
            <span className="trilho" aria-hidden="true" />
          </label>
        )}

        <Erros lista={estado.erros} />
      </div>

      <div className="acao-fixa">
        <button type="submit" className="btn cheio" disabled={!pronto || pendente}>
          {pendente ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar despesa'}
        </button>
      </div>
    </form>
  )
}
