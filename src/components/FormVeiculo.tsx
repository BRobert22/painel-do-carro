'use client'

import { useActionState } from 'react'
import { salvarVeiculo } from '../app/ajustes/actions'
import type { EstadoVeiculo, ValoresVeiculo } from '../lib/configuracoes-form'
import { Campo, Erros } from './campos'

const inicial: EstadoVeiculo = { erros: [] }

export function FormVeiculo({ valores }: { valores: ValoresVeiculo }) {
  const [estado, acao, pendente] = useActionState(salvarVeiculo, inicial)
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : estado.ok ? 'ok' : 'form'
  return (
    <form action={acao} className="cartao formulario" key={chave}>
      <Campo rotulo="Nome do carro">
        <span className="entrada"><input type="text" name="nome" defaultValue={v.nome} autoComplete="off" required /></span>
      </Campo>
      <div className="duas">
        <Campo rotulo="Placa">
          <span className="entrada"><input type="text" name="placa" defaultValue={v.placa} autoComplete="off" /></span>
        </Campo>
        <Campo rotulo="Ano">
          <span className="entrada"><input name="ano" inputMode="numeric" defaultValue={v.ano} autoComplete="off" /></span>
        </Campo>
      </div>
      <div className="duas">
        <Campo rotulo="Odômetro inicial">
          <span className="entrada">
            <input name="odometroInicial" inputMode="numeric" defaultValue={v.odometroInicial} autoComplete="off" />
            <span className="u">km</span>
          </span>
        </Campo>
        <Campo rotulo="Capacidade do tanque">
          <span className="entrada">
            <input name="capacidadeTanqueL" inputMode="decimal" defaultValue={v.capacidadeTanqueL} autoComplete="off" />
            <span className="u">L</span>
          </span>
        </Campo>
      </div>
      <Erros lista={estado.erros} />
      {estado.ok && <p className="sucesso" role="status">Veículo salvo.</p>}
      <button type="submit" className="btn cheio" disabled={pendente}>{pendente ? 'Salvando…' : 'Salvar veículo'}</button>
    </form>
  )
}
