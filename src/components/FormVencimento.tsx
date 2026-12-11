'use client'

import { useActionState, useState } from 'react'
import { salvarVencimento } from '../app/registrar/actions'
import type { EstadoVencimento, ValoresVencimento } from '../lib/vencimento-form'
import { Campo, Erros, Segmentado } from './campos'
import type { OpcaoCategoria } from './FormDespesa'

const inicial: EstadoVencimento = { erros: [] }

type Por = 'data' | 'km' | 'ambos'

function porInicial(v: ValoresVencimento): Por {
  if (v.dataAlvo && v.odometroAlvo) return 'ambos'
  if (v.odometroAlvo) return 'km'
  return 'data'
}

export function FormVencimento({
  valores,
  categorias,
  odometroAtual,
}: {
  valores: ValoresVencimento
  categorias: OpcaoCategoria[]
  odometroAtual: number | null
}) {
  const [estado, acao, pendente] = useActionState(salvarVencimento, inicial)
  const v = estado.valores ?? valores
  const [por, setPor] = useState<Por>(porInicial(v))
  const [categoriaId, setCategoriaId] = useState(v.categoriaId || String(categorias[0]?.id ?? ''))
  const [descricao, setDescricao] = useState(v.descricao)
  const [repetir, setRepetir] = useState(v.recorrente)

  const comData = por !== 'km'
  const comKm = por !== 'data'

  return (
    <form action={acao} className="registro">
      <div className="campos">
        <Campo rotulo="Descrição">
          <span className="entrada">
            <input
              type="text"
              name="descricao"
              placeholder="Ex.: troca de óleo e filtro"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              autoFocus
              required
            />
          </span>
        </Campo>

        <div className="campo">
          <span className="rotulo">Categoria</span>
          <div className="chips" role="radiogroup" aria-label="Categoria">
            {categorias.map((c) => (
              <label key={c.id} className="chip">
                <input
                  type="radio"
                  name="categoriaId"
                  value={c.id}
                  checked={categoriaId === String(c.id)}
                  onChange={() => setCategoriaId(String(c.id))}
                />
                {c.nome}
              </label>
            ))}
          </div>
        </div>

        <div className="campo">
          <span className="rotulo">Vence por</span>
          <Segmentado
            nome="por"
            rotulo="Vence por"
            opcoes={[
              { valor: 'data', rotulo: 'Data' },
              { valor: 'km', rotulo: 'Quilometragem' },
              { valor: 'ambos', rotulo: 'Os dois' },
            ]}
            valor={por}
            onChange={(x) => setPor(x as Por)}
          />
        </div>

        {comData && (
          <Campo rotulo="Data">
            <span className="entrada">
              <input type="date" name="dataAlvo" defaultValue={v.dataAlvo} required />
            </span>
          </Campo>
        )}
        {comKm && (
          <Campo
            rotulo="Quilometragem"
            ajuda={odometroAtual !== null ? `Odômetro atual: ${odometroAtual.toLocaleString('pt-BR')} km` : undefined}
          >
            <span className="entrada">
              <input
                name="odometroAlvo"
                inputMode="numeric"
                autoComplete="off"
                defaultValue={v.odometroAlvo || (odometroAtual !== null ? String(odometroAtual) : '')}
                required
              />
              <span className="u">km</span>
            </span>
          </Campo>
        )}

        <label className="interruptor">
          <span className="texto">
            <span className="titulo headline">Repetir</span>
            <span className="ajuda">Ao concluir, agenda o próximo automaticamente.</span>
          </span>
          <input type="checkbox" name="recorrente" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} />
          <span className="trilho" aria-hidden="true" />
        </label>

        {repetir && (
          <div className="duas">
            <Campo rotulo="A cada (meses)">
              <span className="entrada">
                <input name="intervaloMeses" inputMode="numeric" autoComplete="off" defaultValue={v.intervaloMeses} />
                <span className="u">meses</span>
              </span>
            </Campo>
            <Campo rotulo="A cada (km)">
              <span className="entrada">
                <input name="intervaloKm" inputMode="numeric" autoComplete="off" defaultValue={v.intervaloKm} />
                <span className="u">km</span>
              </span>
            </Campo>
          </div>
        )}

        <Campo rotulo="Valor estimado (opcional)">
          <span className="entrada">
            <span className="u">R$</span>
            <input name="valorEstimado" inputMode="decimal" autoComplete="off" placeholder="0,00" defaultValue={v.valorEstimado} />
          </span>
        </Campo>

        <Erros lista={estado.erros} />
      </div>

      <div className="acao-fixa">
        <button type="submit" className="btn cheio" disabled={descricao.trim() === '' || categoriaId === '' || pendente}>
          {pendente ? 'Salvando…' : 'Salvar vencimento'}
        </button>
      </div>
    </form>
  )
}
