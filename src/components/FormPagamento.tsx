'use client'

import { useActionState } from 'react'
import { pagarVencimento } from '../app/vencimentos/actions'
import type { EstadoPagamento, ValoresPagamento } from '../lib/vencimento-form'
import { Campo, Erros } from './campos'

const inicial: EstadoPagamento = { erros: [] }

/** Concluir: registra data e odômetro, cria a despesa e agenda o próximo (se recorrente). */
export function FormPagamento({
  id,
  valores,
  recorrente,
}: {
  id: number
  valores: ValoresPagamento
  recorrente: boolean
}) {
  const [estado, acao, pendente] = useActionState(pagarVencimento, inicial)
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : 'form'
  return (
    <details open={estado.erros.length > 0} className="concluir">
      <summary className="btn q sm">Concluir</summary>
      <form action={acao} className="formulario" key={chave}>
        <input type="hidden" name="id" value={id} />
        <div className="duas">
          <Campo rotulo="Data">
            <span className="entrada">
              <input type="date" name="data" defaultValue={v.data} required />
            </span>
          </Campo>
          <Campo rotulo="Odômetro">
            <span className="entrada">
              <input name="odometro" inputMode="numeric" autoComplete="off" defaultValue={v.odometro} required />
              <span className="u">km</span>
            </span>
          </Campo>
        </div>
        <Campo rotulo="Valor pago">
          <span className="entrada">
            <span className="u">R$</span>
            <input name="valor" inputMode="decimal" autoComplete="off" placeholder="0,00" defaultValue={v.valor} required />
          </span>
        </Campo>
        <Erros lista={estado.erros} />
        <button type="submit" className="btn cheio" disabled={pendente}>
          {pendente ? 'Salvando…' : recorrente ? 'Concluir e agendar próximo' : 'Concluir'}
        </button>
      </form>
    </details>
  )
}
