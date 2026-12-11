'use client'

import { useId, useMemo, useState } from 'react'
import { buscarOpcoesPeca, normalizarNome, type OpcaoCatalogo } from '../domain/catalogo-pecas'

export type PecaEscolhida =
  | { tipo: 'existente'; opcao: OpcaoCatalogo }
  | { tipo: 'catalogo'; opcao: OpcaoCatalogo }
  | { tipo: 'nova'; nome: string }

const LIMITE = 40

/**
 * Busca de peça: digita para filtrar o catálogo (e as peças já usadas), escolhe da lista
 * ou cria uma nova com o nome digitado. Envia `pecaId` (já cadastrada) ou `pecaNome`.
 */
export function SeletorPeca({
  opcoes,
  escolhida,
  onEscolher,
  podeLimpar,
}: {
  opcoes: OpcaoCatalogo[]
  escolhida: PecaEscolhida | null
  onEscolher: (p: PecaEscolhida | null) => void
  podeLimpar: boolean
}) {
  const idLista = useId()
  const [termo, setTermo] = useState('')
  const [aberto, setAberto] = useState(false)

  const achadas = useMemo(() => buscarOpcoesPeca(opcoes, termo), [opcoes, termo])
  const visiveis = achadas.slice(0, LIMITE)
  const exata = opcoes.some((o) => normalizarNome(o.nome) === normalizarNome(termo))
  const grupos = useMemo(() => {
    const m = new Map<string, OpcaoCatalogo[]>()
    for (const o of visiveis) m.set(o.grupo, [...(m.get(o.grupo) ?? []), o])
    return [...m.entries()]
  }, [visiveis])

  function escolher(o: OpcaoCatalogo) {
    onEscolher({ tipo: o.id === null ? 'catalogo' : 'existente', opcao: o })
    setTermo('')
    setAberto(false)
  }

  const nomeEscolhido =
    escolhida === null ? null : escolhida.tipo === 'nova' ? escolhida.nome : escolhida.opcao.nome
  const grupoEscolhido = escolhida && escolhida.tipo !== 'nova' ? escolhida.opcao.grupo : null

  return (
    <div className="campo seletor-peca">
      <span className="rotulo">Peça (opcional)</span>
      {escolhida && nomeEscolhido ? (
        <div className="peca-escolhida">
          {escolhida.tipo === 'existente' ? (
            <input type="hidden" name="pecaId" value={escolhida.opcao.id ?? ''} />
          ) : (
            <input type="hidden" name="pecaNome" value={nomeEscolhido} />
          )}
          <span className="cresce">
            <span className="titulo">{nomeEscolhido}</span>
            {grupoEscolhido && <span className="sub"> · {grupoEscolhido}</span>}
          </span>
          {podeLimpar && (
            <button type="button" className="btn sm q" onClick={() => onEscolher(null)}>
              Trocar
            </button>
          )}
        </div>
      ) : (
        <>
          <span className="entrada">
            <input
              type="text"
              role="combobox"
              aria-expanded={aberto}
              aria-controls={idLista}
              autoComplete="off"
              placeholder="Buscar peça: óleo, pastilha, bateria…"
              value={termo}
              onChange={(e) => {
                setTermo(e.target.value)
                setAberto(true)
              }}
              onFocus={() => setAberto(true)}
            />
          </span>
          <span className="ajuda">
            Deixe em branco para uma manutenção sem peça específica (mão de obra, revisão).
          </span>
          {aberto && (
            <div className="opcoes-peca" id={idLista} role="listbox" aria-label="Peças">
              {grupos.map(([grupo, itens]) => (
                <div key={grupo}>
                  <div className="grupo-rotulo">{grupo}</div>
                  {itens.map((o) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      key={`${o.id ?? 'c'}-${o.nome}`}
                      className="opcao-peca"
                      onClick={() => escolher(o)}
                    >
                      {o.nome}
                      {o.id !== null && <span className="sub"> · já usada</span>}
                    </button>
                  ))}
                </div>
              ))}
              {achadas.length > LIMITE && (
                <div className="sub" style={{ padding: '8px 12px' }}>
                  Mostrando {LIMITE} de {achadas.length}: continue digitando para filtrar.
                </div>
              )}
              {termo.trim() !== '' && !exata && (
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  className="opcao-peca nova"
                  onClick={() => {
                    onEscolher({ tipo: 'nova', nome: termo.trim() })
                    setTermo('')
                    setAberto(false)
                  }}
                >
                  Criar peça “{termo.trim()}”
                </button>
              )}
              {achadas.length === 0 && termo.trim() === '' && <div className="sub">Nenhuma peça.</div>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
