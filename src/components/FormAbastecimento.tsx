'use client'

import { useActionState } from 'react'
import { salvarAbastecimento } from '../app/abastecimentos/actions'
import type { EstadoForm } from '../lib/abastecimento-form'

export interface ValoresIniciais {
  id?: number
  data: string
  odometro?: number
  litros?: number
  valorPago?: number
  tipo?: string
  tanqueCheio: boolean
  precoTabela?: number | null
}

const inicial: EstadoForm = { erros: [], avisos: [] }

export function FormAbastecimento({ valores }: { valores: ValoresIniciais }) {
  const [estado, acao, pendente] = useActionState(salvarAbastecimento, inicial)
  return (
    <form action={acao} className="form" key={estado.ok ? 'ok' : 'form'}>
      {valores.id !== undefined && <input type="hidden" name="id" value={valores.id} />}
      <label>Data
        <input type="date" name="data" defaultValue={valores.data} required />
      </label>
      <label>Odômetro (km)
        <input type="number" name="odometro" inputMode="numeric" min={0} step={1} defaultValue={valores.odometro} required />
      </label>
      <label>Litros
        <input type="number" name="litros" inputMode="decimal" min={0} step="0.001" defaultValue={valores.litros} required />
      </label>
      <label>Valor pago (R$)
        <input type="number" name="valorPago" inputMode="decimal" min={0} step="0.01" defaultValue={valores.valorPago} required />
      </label>
      <label>Tipo
        <select name="tipo" defaultValue={valores.tipo ?? 'gasolina_comum'}>
          <option value="gasolina_comum">Gasolina comum</option>
          <option value="gasolina_aditivada">Gasolina aditivada</option>
          <option value="etanol">Etanol</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="tanqueCheio" defaultChecked={valores.tanqueCheio} /> Tanque cheio
      </label>
      <label>Preço de tabela (R$/L, opcional)
        <input type="number" name="precoTabela" inputMode="decimal" min={0} step="0.01" defaultValue={valores.precoTabela ?? undefined} />
      </label>

      {estado.erros.length > 0 && (
        <ul className="erros" role="alert">
          {estado.erros.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {estado.avisos.length > 0 && (
        <div className="avisos" role="alert">
          <ul>{estado.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
          <label className="check">
            <input type="checkbox" name="confirmado" /> Confirmar mesmo assim
          </label>
        </div>
      )}
      {estado.ok && <p className="sucesso">Abastecimento salvo.</p>}
      <button type="submit" disabled={pendente}>{pendente ? 'Salvando...' : 'Salvar'}</button>
    </form>
  )
}
