'use client'

import { useActionState } from 'react'
import { iniciarVeiculo } from '../app/ajustes/actions'
import type { EstadoVeiculo, ValoresVeiculo } from '../lib/configuracoes-form'
import { Campo, Erros } from './campos'

const inicial: EstadoVeiculo = { erros: [] }

/** Primeiro uso: só nome do carro e odômetro atual; a placa é opcional. */
export function FormPrimeiroUso({ valores }: { valores: ValoresVeiculo }) {
  const [estado, acao, pendente] = useActionState(iniciarVeiculo, inicial)
  const v = estado.valores ?? valores
  return (
    <form action={acao} className="cartao formulario">
      <h2 className="headline">Comece pelo seu carro</h2>
      <p className="sub">Com o nome e o odômetro atual, o primeiro abastecimento é o passo seguinte.</p>
      <input type="hidden" name="ano" value={v.ano} />
      <input type="hidden" name="capacidadeTanqueL" value={v.capacidadeTanqueL} />
      <Campo rotulo="Nome do carro">
        <span className="entrada">
          <input type="text" name="nome" defaultValue={v.nome} autoComplete="off" required />
        </span>
      </Campo>
      <Campo rotulo="Odômetro atual">
        <span className="entrada">
          <input name="odometroInicial" inputMode="numeric" autoComplete="off" defaultValue={v.odometroInicial} required />
          <span className="u">km</span>
        </span>
      </Campo>
      <Campo rotulo="Placa (opcional)">
        <span className="entrada">
          <input type="text" name="placa" defaultValue={v.placa} autoComplete="off" />
        </span>
      </Campo>
      <Erros lista={estado.erros} />
      <button type="submit" className="btn cheio" disabled={pendente}>
        {pendente ? 'Salvando…' : 'Continuar'}
      </button>
    </form>
  )
}
