'use client'

import { useActionState } from 'react'
import { salvarVencimento } from '../app/vencimentos/actions'
import type { EstadoVencimento, ValoresVencimento } from '../lib/vencimento-form'
import type { OpcaoCategoria } from './FormDespesa'

const inicial: EstadoVencimento = { erros: [] }

export function FormVencimento({
  valores,
  categorias,
}: {
  valores: ValoresVencimento
  categorias: OpcaoCategoria[]
}) {
  const [estado, acao, pendente] = useActionState(salvarVencimento, inicial)
  // O React 19 reseta campos não controlados após a action: o eco vira o novo defaultValue.
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : estado.ok ? 'ok' : 'form'
  return (
    <form action={acao} className="form" key={chave}>
      <label>Descrição
        <input type="text" name="descricao" defaultValue={v.descricao} required />
      </label>
      <label>Categoria
        <select name="categoriaId" defaultValue={v.categoriaId} required>
          <option value="" disabled>Escolha...</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </label>
      <label>Data alvo
        <input type="date" name="dataAlvo" defaultValue={v.dataAlvo} />
      </label>
      <label>Km alvo
        <input type="number" name="odometroAlvo" inputMode="numeric" min={1} step={1} defaultValue={v.odometroAlvo} />
      </label>
      <label className="check">
        <input type="checkbox" name="recorrente" defaultChecked={v.recorrente} /> Recorrente
      </label>
      <label>Repetir a cada (meses)
        <input type="number" name="intervaloMeses" inputMode="numeric" min={1} step={1} defaultValue={v.intervaloMeses} />
      </label>
      <label>Repetir a cada (km)
        <input type="number" name="intervaloKm" inputMode="numeric" min={1} step={1} defaultValue={v.intervaloKm} />
      </label>
      <label>Valor estimado (R$, opcional)
        <input type="number" name="valorEstimado" inputMode="decimal" min={0} step="0.01" defaultValue={v.valorEstimado} />
      </label>
      <p className="vazio">Informe a data alvo e/ou o km alvo. Se for recorrente, informe o intervalo em meses e/ou km.</p>
      {estado.erros.length > 0 && (
        <ul className="erros" role="alert">
          {estado.erros.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {estado.ok && <p className="sucesso">Vencimento salvo.</p>}
      <button type="submit" disabled={pendente}>{pendente ? 'Salvando...' : 'Salvar'}</button>
    </form>
  )
}
