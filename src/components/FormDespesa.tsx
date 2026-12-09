'use client'

import { useActionState } from 'react'
import { salvarDespesa } from '../app/despesas/actions'
import type { EstadoDespesa, ValoresDespesa } from '../lib/despesa-form'

export interface OpcaoCategoria {
  id: number
  nome: string
}

const inicial: EstadoDespesa = { erros: [] }

export function FormDespesa({
  valores,
  categorias,
}: {
  valores: ValoresDespesa
  categorias: OpcaoCategoria[]
}) {
  const [estado, acao, pendente] = useActionState(salvarDespesa, inicial)
  // O React 19 reseta campos não controlados após a action: o eco vira o novo defaultValue.
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : estado.ok ? 'ok' : 'form'
  return (
    <form action={acao} className="form" key={chave}>
      {v.id !== '' && <input type="hidden" name="id" value={v.id} />}
      <label>Data
        <input type="date" name="data" defaultValue={v.data} required />
      </label>
      <label>Categoria
        <select name="categoriaId" defaultValue={v.categoriaId} required>
          <option value="" disabled>Escolha...</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </label>
      <label>Descrição
        <input type="text" name="descricao" defaultValue={v.descricao} required />
      </label>
      <label>Valor (R$)
        <input type="number" name="valor" inputMode="decimal" min={0} step="0.01" defaultValue={v.valor} required />
      </label>
      <label>Odômetro (km, opcional)
        <input type="number" name="odometro" inputMode="numeric" min={0} step={1} defaultValue={v.odometro} />
      </label>
      <label>Fornecedor (opcional)
        <input type="text" name="fornecedor" defaultValue={v.fornecedor} />
      </label>
      {estado.erros.length > 0 && (
        <ul className="erros" role="alert">
          {estado.erros.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {estado.ok && <p className="sucesso">Despesa salva.</p>}
      <button type="submit" disabled={pendente}>{pendente ? 'Salvando...' : 'Salvar'}</button>
    </form>
  )
}
