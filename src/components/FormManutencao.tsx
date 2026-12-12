'use client'

import { useActionState, useMemo, useState } from 'react'
import { salvarManutencao } from '../app/registrar/actions'
import { opcoesDePeca, type OpcaoCatalogo, type PecaDoBanco } from '../domain/catalogo-pecas'
import { estimarOdometro } from '../domain/odometro-estimado'
import { calcularParcelas } from '../domain/parcelas'
import { formatarData, formatarMoeda } from '../lib/formato'
import type { EstadoTroca, ValoresTroca } from '../lib/troca-form'
import { Campo, Erros } from './campos'
import { SeletorPeca, type PecaEscolhida } from './SeletorPeca'

const inicial: EstadoTroca = { erros: [] }

const rotuloVida = (km: number | null, meses: number | null) =>
  [km !== null ? `${km.toLocaleString('pt-BR')} km` : null, meses !== null ? `${meses} meses` : null]
    .filter(Boolean)
    .join(' ou ') || null

export function FormManutencao({
  valores,
  pecas,
  abastecimentos,
  ultimoOdometro,
  editando,
}: {
  valores: ValoresTroca
  pecas: PecaDoBanco[]
  abastecimentos: { data: string; odometro: number }[]
  ultimoOdometro: number | null
  editando: boolean
}) {
  const [estado, acao, pendente] = useActionState(salvarManutencao, inicial)
  const v = estado.valores ?? valores
  const opcoes = useMemo(() => opcoesDePeca(pecas), [pecas])

  const inicialEscolhida = (): PecaEscolhida | null => {
    if (v.pecaId !== '') {
      const o = opcoes.find((x) => String(x.id) === v.pecaId)
      return o ? { tipo: 'existente', opcao: o } : null
    }
    return v.pecaNome !== '' ? { tipo: 'nova', nome: v.pecaNome } : null
  }
  const [escolhida, setEscolhida] = useState<PecaEscolhida | null>(inicialEscolhida)
  const [data, setData] = useState(v.data)
  const [odometro, setOdometro] = useState(v.odometro)
  const [estimado, setEstimado] = useState(v.odometroEstimado)
  const [valor, setValor] = useState(v.valor)
  const [parcelas, setParcelas] = useState(v.parcelas)
  const [descricao, setDescricao] = useState('')
  const [agendar, setAgendar] = useState(true)

  const estimativa = useMemo(() => estimarOdometro(data, abastecimentos), [data, abastecimentos])

  function mudarData(nova: string) {
    setData(nova)
    // Só mexe no km quando ele está vazio ou ainda é uma estimativa: nunca sobrescreve o que foi digitado.
    if (odometro === '' || estimado) {
      const e = estimarOdometro(nova, abastecimentos)
      setOdometro(e ? String(e.odometro) : '')
      setEstimado(Boolean(e))
    }
  }

  const comPeca = escolhida !== null
  const vidaUtil: OpcaoCatalogo | null = escolhida && escolhida.tipo !== 'nova' ? escolhida.opcao : null
  const vidaTexto = vidaUtil ? rotuloVida(vidaUtil.vidaUtilKm, vidaUtil.vidaUtilMeses) : null

  const numeroParcelas = Number(parcelas) || 1
  const totalNumero = Number(valor.replace(',', '.'))
  let resumoParcelas: string | null = null
  if (numeroParcelas > 1 && numeroParcelas <= 60 && totalNumero > 0) {
    const [primeira, segunda] = calcularParcelas({ data: '2000-01-01', valor: totalNumero, parcelas: numeroParcelas })
    resumoParcelas =
      primeira.valor === segunda.valor
        ? `${numeroParcelas}x de ${formatarMoeda(primeira.valor)}`
        : `1ª de ${formatarMoeda(primeira.valor)} e ${numeroParcelas - 1}x de ${formatarMoeda(segunda.valor)}`
  }

  // Km em branco é válido quando dá para estimar pela data (o servidor faz a mesma conta).
  const pronto = comPeca
    ? data !== '' && (odometro !== '' || estimativa !== null)
    : data !== '' && descricao.trim() !== '' && totalNumero > 0

  return (
    <form action={acao} className="registro">
      {v.id !== '' && <input type="hidden" name="id" value={v.id} />}
      {estimado && <input type="hidden" name="odometroEstimado" value="1" />}
      <div className="campos">
        <SeletorPeca opcoes={opcoes} escolhida={escolhida} onEscolher={setEscolhida} podeLimpar={!editando} />

        {!comPeca && (
          <Campo rotulo="O que foi feito?">
            <span className="entrada">
              <input
                type="text"
                name="descricao"
                placeholder="Ex.: revisão dos 40 mil, mão de obra"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                required
              />
            </span>
          </Campo>
        )}

        <Campo rotulo="Data">
          <span className="entrada">
            <input type="date" name="data" value={data} onChange={(e) => mudarData(e.target.value)} required />
          </span>
        </Campo>

        <Campo
          rotulo={comPeca ? 'Km da troca' : 'Km (opcional)'}
          ajuda={
            estimado && estimativa ? (
              <>
                <span
                  className="estimado"
                  title={`Estimado pela data, entre os abastecimentos de ${formatarData(estimativa.entre.de)} e ${formatarData(estimativa.entre.ate)}. Pode editar.`}
                >
                  ≈ estimado
                </span>{' '}
                Entre os abastecimentos de {formatarData(estimativa.entre.de)} e {formatarData(estimativa.entre.ate)}.
                Pode editar.
              </>
            ) : odometro === '' && estimativa !== null ? (
              `Em branco, o km será estimado pela data (≈ ${estimativa.odometro.toLocaleString('pt-BR')} km), entre os abastecimentos de ${formatarData(estimativa.entre.de)} e ${formatarData(estimativa.entre.ate)}.`
            ) : ultimoOdometro !== null ? (
              `Hoje: ${ultimoOdometro.toLocaleString('pt-BR')} km. Para uma troca antiga, escolha a data para estimar o km ou digite o km da época.`
            ) : undefined
          }
        >
          <span className="entrada grande">
            <input
              name="odometro"
              inputMode="numeric"
              autoComplete="off"
              placeholder={ultimoOdometro !== null ? ultimoOdometro.toLocaleString('pt-BR') : '0'}
              value={odometro}
              onChange={(e) => {
                setOdometro(e.target.value.replace(/\D/g, ''))
                setEstimado(false)
              }}
              autoFocus={!comPeca}
              required={comPeca && !estimativa}
            />
            <span className="u">km</span>
          </span>
        </Campo>

        <Campo
          rotulo={numeroParcelas > 1 ? 'Valor total' : comPeca ? 'Valor (opcional)' : 'Valor'}
          ajuda={comPeca ? 'Com valor, também entra como despesa de Manutenção.' : undefined}
        >
          <span className="entrada">
            <span className="u">R$</span>
            <input
              name="valor"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required={!comPeca}
            />
          </span>
        </Campo>

        <Campo
          rotulo="Parcelas"
          ajuda={resumoParcelas ? `${resumoParcelas}, uma por mês a partir da data` : '1 = à vista'}
        >
          <span className="entrada">
            <input
              name="parcelas"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1"
              value={parcelas}
              onChange={(e) => setParcelas(e.target.value.replace(/\D/g, ''))}
            />
            <span className="u">x</span>
          </span>
        </Campo>

        {comPeca && (
          <Campo rotulo="Código da peça (opcional)">
            <span className="entrada">
              <input
                type="text"
                name="codigo"
                placeholder="Ex.: 166200Y061"
                autoComplete="off"
                maxLength={60}
                defaultValue={v.codigo}
              />
            </span>
          </Campo>
        )}

        {comPeca && (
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
        )}

        {!editando && comPeca && vidaTexto && (
          <label className="interruptor">
            <span className="texto">
              <span className="titulo headline">Agendar a próxima</span>
              <span className="ajuda">Cria o vencimento em {vidaTexto}.</span>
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
          {pendente ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar manutenção'}
        </button>
      </div>
    </form>
  )
}
