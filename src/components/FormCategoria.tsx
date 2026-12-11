'use client'

import { useActionState } from 'react'
import { salvarCategoria } from '../app/ajustes/actions'
import type { EstadoCategoria } from '../lib/configuracoes-form'
import { Erros } from './campos'

const inicial: EstadoCategoria = { erros: [] }

/** Sem `id`: cria categoria. Com `id`: renomeia. */
export function FormCategoria({ id, nome }: { id?: number; nome?: string }) {
  const [estado, acao, pendente] = useActionState(salvarCategoria, inicial)
  const valor = estado.nome ?? nome ?? ''
  const chave = estado.erros.length ? `erro:${estado.nome}` : estado.ok ? `ok:${valor}` : 'form'
  return (
    <form action={acao} key={chave}>
      {id !== undefined && <input type="hidden" name="id" value={id} />}
      <div className="categoria-linha">
        <span className="entrada">
          <input
            type="text"
            name="nome"
            defaultValue={id === undefined && estado.ok ? '' : valor}
            placeholder="Nome da categoria"
            aria-label="Nome da categoria"
            autoComplete="off"
            required
          />
        </span>
        <button type="submit" className="btn s sm" disabled={pendente}>
          {id === undefined ? 'Criar' : 'Renomear'}
        </button>
      </div>
      <Erros lista={estado.erros} />
    </form>
  )
}
