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
  const eco = estado.valores
  const v: ValoresIniciais = eco
    ? {
        id: eco.id !== '' ? Number(eco.id) : undefined,
        data: eco.data,
        odometro: eco.odometro as unknown as number,
        litros: eco.litros as unknown as number,
        valorPago: eco.valorPago as unknown as number,
        tipo: eco.tipo,
        tanqueCheio: eco.tanqueCheio,
        precoTabela: eco.precoTabela as unknown as number,
      }
    : valores
  // Remonta o formulário com os valores ecoados: o React 19 reseta campos não
  // controlados após cada action, então o eco vira o novo defaultValue.
  const chave = eco ? JSON.stringify(eco) + estado.avisos.join('|') : estado.ok ? 'ok' : 'form'
  return (
    <form action={acao} className="form" key={chave}>
      {v.id !== undefined && <input type="hidden" name="id" value={v.id} />}
      <label>Data
        <input type="date" name="data" defaultValue={v.data} required />
      </label>
      <label>Odômetro (km)
        <input type="number" name="odometro" inputMode="numeric" min={0} step={1} defaultValue={v.odometro} required />
      </label>
      <label>Litros
        <input type="number" name="litros" inputMode="decimal" min={0} step="0.001" defaultValue={v.litros} required />
      </label>
      <label>Valor pago (R$)
        <input type="number" name="valorPago" inputMode="decimal" min={0} step="0.01" defaultValue={v.valorPago} required />
      </label>
      <label>Tipo
        <select name="tipo" defaultValue={v.tipo ?? 'gasolina_comum'}>
          <option value="gasolina_comum">Gasolina comum</option>
          <option value="gasolina_aditivada">Gasolina aditivada</option>
          <option value="etanol">Etanol</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="tanqueCheio" defaultChecked={v.tanqueCheio} /> Tanque cheio
      </label>
      <label>Preço de tabela (R$/L, opcional)
        <input type="number" name="precoTabela" inputMode="decimal" min={0} step="0.01" defaultValue={v.precoTabela ?? undefined} />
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
