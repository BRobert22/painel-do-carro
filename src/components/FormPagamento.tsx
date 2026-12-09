'use client'

import { useActionState } from 'react'
import { pagarVencimento } from '../app/vencimentos/actions'
import type { EstadoPagamento, ValoresPagamento } from '../lib/vencimento-form'

const inicial: EstadoPagamento = { erros: [] }

export function FormPagamento({ id, valores }: { id: number; valores: ValoresPagamento }) {
  const [estado, acao, pendente] = useActionState(pagarVencimento, inicial)
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : 'form'
  return (
    <details open={estado.erros.length > 0}>
      <summary>Marcar como pago</summary>
      <form action={acao} className="form" key={chave}>
        <input type="hidden" name="id" value={id} />
        <label>Data do pagamento
          <input type="date" name="data" defaultValue={v.data} required />
        </label>
        <label>Odômetro (km)
          <input type="number" name="odometro" inputMode="numeric" min={0} step={1} defaultValue={v.odometro} required />
        </label>
        <label>Valor pago (R$)
          <input type="number" name="valor" inputMode="decimal" min={0} step="0.01" defaultValue={v.valor} required />
        </label>
        {estado.erros.length > 0 && (
          <ul className="erros" role="alert">
            {estado.erros.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        <button type="submit" disabled={pendente}>{pendente ? 'Salvando...' : 'Confirmar pagamento'}</button>
      </form>
    </details>
  )
}
