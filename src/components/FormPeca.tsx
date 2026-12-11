'use client'

import { useActionState } from 'react'
import { salvarPeca } from '../app/ajustes/actions'
import type { EstadoPeca } from '../lib/peca-form'
import { Erros } from './campos'

const inicial: EstadoPeca = { erros: [] }

/** Sem `peca`: cria. Com `peca`: edita nome e vida útil esperada. */
export function FormPeca({
  peca,
}: {
  peca?: { id: number; nome: string; vidaUtilKm: number | null; vidaUtilMeses: number | null }
}) {
  const [estado, acao, pendente] = useActionState(salvarPeca, inicial)
  const v = estado.valores
  const nome = v?.nome ?? peca?.nome ?? ''
  const km = v?.vidaUtilKm ?? (peca?.vidaUtilKm != null ? String(peca.vidaUtilKm) : '')
  const meses = v?.vidaUtilMeses ?? (peca?.vidaUtilMeses != null ? String(peca.vidaUtilMeses) : '')
  const chave = estado.erros.length ? `erro:${nome}:${km}:${meses}` : estado.ok ? `ok:${nome}:${km}:${meses}` : 'form'
  const limpar = !peca && estado.ok
  return (
    <form action={acao} key={chave}>
      {peca && <input type="hidden" name="id" value={peca.id} />}
      <div className="peca-linha">
        <span className="entrada nome">
          <input
            type="text"
            name="nome"
            defaultValue={limpar ? '' : nome}
            placeholder="Nome da peça"
            aria-label="Nome da peça"
            autoComplete="off"
            required
          />
        </span>
        <span className="entrada">
          <input
            name="vidaUtilKm"
            inputMode="numeric"
            defaultValue={limpar ? '' : km}
            placeholder="—"
            aria-label="Vida útil esperada em km"
            autoComplete="off"
          />
          <span className="u">km</span>
        </span>
        <span className="entrada">
          <input
            name="vidaUtilMeses"
            inputMode="numeric"
            defaultValue={limpar ? '' : meses}
            placeholder="—"
            aria-label="Vida útil esperada em meses"
            autoComplete="off"
          />
          <span className="u">meses</span>
        </span>
        <button type="submit" className="btn s sm" disabled={pendente}>
          {peca ? 'Salvar' : 'Criar'}
        </button>
      </div>
      <Erros lista={estado.erros} />
    </form>
  )
}
