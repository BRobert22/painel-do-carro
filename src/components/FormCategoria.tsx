'use client'

import { useActionState } from 'react'
import { salvarCategoria } from '../app/configuracoes/actions'
import type { EstadoCategoria } from '../lib/configuracoes-form'

const inicial: EstadoCategoria = { erros: [] }

/** Sem `id`: cria categoria. Com `id`: renomeia. */
export function FormCategoria({ id, nome }: { id?: number; nome?: string }) {
  const [estado, acao, pendente] = useActionState(salvarCategoria, inicial)
  const valor = estado.nome ?? nome ?? ''
  const chave = estado.erros.length ? `erro:${estado.nome}` : estado.ok ? `ok:${valor}` : 'form'
  return (
    <form action={acao} className="form em-linha" key={chave}>
      {id !== undefined && <input type="hidden" name="id" value={id} />}
      <input
        type="text"
        name="nome"
        defaultValue={id === undefined && estado.ok ? '' : valor}
        placeholder="Nome da categoria"
        aria-label="Nome da categoria"
        required
      />
      <button type="submit" disabled={pendente}>{id === undefined ? 'Criar' : 'Renomear'}</button>
      {estado.erros.length > 0 && (
        <ul className="erros" role="alert">
          {estado.erros.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
    </form>
  )
}
