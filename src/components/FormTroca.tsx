'use client'

import { useActionState, useState } from 'react'
import { salvarTroca } from '../app/registrar/actions'
import type { EstadoTroca, ValoresTroca } from '../lib/troca-form'
import { Campo, Erros } from './campos'

export interface OpcaoPeca {
  id: number
  nome: string
  /** "10.000 km ou 12 meses"; null quando a peça não tem vida útil esperada. */
  vidaUtil: string | null
}

const inicial: EstadoTroca = { erros: [] }

export function FormTroca({
  valores,
  pecas,
  ultimoOdometro,
  editando,
}: {
  valores: ValoresTroca
  pecas: OpcaoPeca[]
  ultimoOdometro: number | null
  editando: boolean
}) {
  const [estado, acao, pendente] = useActionState(salvarTroca, inicial)
  const v = estado.valores ?? valores
  const [pecaId, setPecaId] = useState(v.pecaId || String(pecas[0]?.id ?? ''))
  const [odometro, setOdometro] = useState(v.odometro)
  const [agendar, setAgendar] = useState(true)

  const peca = pecas.find((p) => String(p.id) === pecaId)
  const pronto = pecaId !== '' && odometro !== ''

  return (
    <form action={acao} className="registro">
      {v.id !== '' && <input type="hidden" name="id" value={v.id} />}
      <div className="campos">
        <div className="campo">
          <span className="rotulo">Peça</span>
          <div className="chips" role="radiogroup" aria-label="Peça">
            {pecas.map((p) => (
              <label key={p.id} className="chip">
                <input
                  type="radio"
                  name="pecaId"
                  value={p.id}
                  checked={pecaId === String(p.id)}
                  onChange={() => setPecaId(String(p.id))}
                />
                {p.nome}
              </label>
            ))}
          </div>
        </div>

        <Campo
          rotulo="Km da troca"
          ajuda={
            ultimoOdometro !== null
              ? `Hoje: ${ultimoOdometro.toLocaleString('pt-BR')} km. Para uma troca antiga, digite o km que o carro tinha na época.`
              : undefined
          }
        >
          <span className="entrada grande">
            <input
              name="odometro"
              inputMode="numeric"
              autoComplete="off"
              placeholder={ultimoOdometro !== null ? ultimoOdometro.toLocaleString('pt-BR') : '0'}
              value={odometro}
              onChange={(e) => setOdometro(e.target.value.replace(/\D/g, ''))}
              autoFocus
              required
            />
            <span className="u">km</span>
          </span>
        </Campo>

        <Campo rotulo="Data">
          <span className="entrada">
            <input type="date" name="data" defaultValue={v.data} required />
          </span>
        </Campo>

        <Campo rotulo="Valor (opcional)" ajuda="Com valor, a troca também entra como despesa de Manutenção.">
          <span className="entrada">
            <span className="u">R$</span>
            <input name="valor" inputMode="decimal" autoComplete="off" placeholder="0,00" defaultValue={v.valor} />
          </span>
        </Campo>

        <Campo rotulo="Observação (opcional)">
          <span className="entrada">
            <input
              type="text"
              name="observacao"
              placeholder="Ex.: marca, dianteiros"
              defaultValue={v.observacao}
            />
          </span>
        </Campo>

        {!editando && peca?.vidaUtil && (
          <label className="interruptor">
            <span className="texto">
              <span className="titulo headline">Agendar a próxima</span>
              <span className="ajuda">Cria o vencimento em {peca.vidaUtil}.</span>
            </span>
            <input
              type="checkbox"
              name="agendar"
              checked={agendar}
              onChange={(e) => setAgendar(e.target.checked)}
            />
            <span className="trilho" aria-hidden="true" />
          </label>
        )}

        <Erros lista={estado.erros} />
      </div>

      <div className="acao-fixa">
        <button type="submit" className="btn cheio" disabled={!pronto || pendente}>
          {pendente ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar troca'}
        </button>
      </div>
    </form>
  )
}
