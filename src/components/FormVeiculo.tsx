'use client'

import { useActionState } from 'react'
import { salvarVeiculo } from '../app/configuracoes/actions'
import type { EstadoVeiculo, ValoresVeiculo } from '../lib/configuracoes-form'

const inicial: EstadoVeiculo = { erros: [] }

export function FormVeiculo({ valores }: { valores: ValoresVeiculo }) {
  const [estado, acao, pendente] = useActionState(salvarVeiculo, inicial)
  const v = estado.valores ?? valores
  const chave = estado.valores ? JSON.stringify(estado.valores) : estado.ok ? 'ok' : 'form'
  return (
    <form action={acao} className="form" key={chave}>
      <label>Nome
        <input type="text" name="nome" defaultValue={v.nome} required />
      </label>
      <label>Placa
        <input type="text" name="placa" defaultValue={v.placa} />
      </label>
      <label>Ano
        <input type="number" name="ano" inputMode="numeric" step={1} defaultValue={v.ano} />
      </label>
      <label>Odômetro inicial (km)
        <input type="number" name="odometroInicial" inputMode="numeric" min={0} step={1} defaultValue={v.odometroInicial} />
      </label>
      <label>Capacidade do tanque (L)
        <input type="number" name="capacidadeTanqueL" inputMode="decimal" min={0} step="0.1" defaultValue={v.capacidadeTanqueL} />
      </label>
      {estado.erros.length > 0 && (
        <ul className="erros" role="alert">
          {estado.erros.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {estado.ok && <p className="sucesso">Veículo salvo.</p>}
      <button type="submit" disabled={pendente}>{pendente ? 'Salvando...' : 'Salvar'}</button>
    </form>
  )
}
