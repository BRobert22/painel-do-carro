'use client'

import Link from 'next/link'
import { useActionState, useState, useTransition } from 'react'
import { desfazerAbastecimento, salvarAbastecimento } from '../app/registrar/actions'
import type { EstadoForm } from '../lib/abastecimento-form'
import { formatarData, formatarKmPorL } from '../lib/formato'
import {
  paraCampo,
  resolverTriade,
  type CampoValor,
} from '../lib/numero-form'
import { Campo, Erros, Segmentado } from './campos'
import { Icone } from './Icone'

const COMBUSTIVEIS = [
  { valor: 'gasolina_comum', rotulo: 'Gasolina comum' },
  { valor: 'gasolina_aditivada', rotulo: 'Gasolina aditivada' },
  { valor: 'etanol', rotulo: 'Etanol' },
]

export interface Editando {
  id: number
  data: string
  odometro: number
  litros: number
  valorPago: number
  tipo: string
  tanqueCheio: boolean
}

export interface PropsFormAbastecimento {
  hoje: string
  ultimo: { odometro: number; data: string } | null
  /** Odômetro conhecido sem abastecimento (o inicial do veículo), só como referência. */
  referencia: number | null
  ultimoTipo: string
  /** Último tanque cheio e litros colocados desde ele, para o consumo previsto. */
  base: { odometro: number; litrosDesde: number } | null
  editando?: Editando
}

const km = (n: number) => n.toLocaleString('pt-BR')
const inicial: EstadoForm = { erros: [], avisos: [] }

export function FormAbastecimento({ hoje, ultimo, referencia, ultimoTipo, base, editando }: PropsFormAbastecimento) {
  const [estado, acao, pendente] = useActionState(salvarAbastecimento, inicial)
  const [, iniciar] = useTransition()

  const [odo, setOdo] = useState(editando ? String(editando.odometro) : '')
  const [tipo, setTipo] = useState(editando?.tipo ?? ultimoTipo)
  const [tanque, setTanque] = useState(editando && !editando.tanqueCheio ? 'parcial' : 'cheio')
  const [data, setData] = useState(editando?.data ?? hoje)
  const [campos, setCampos] = useState<Record<CampoValor, string>>({
    valor: editando ? paraCampo(editando.valorPago, 2, 2) : '',
    litros: editando ? paraCampo(editando.litros, 1, 3) : '',
    preco: '',
  })
  // Os dois últimos campos editados são entradas; o que sobra é calculado.
  const [ultimos, setUltimos] = useState<CampoValor[]>(['valor', 'litros'])
  const [escondido, setEscondido] = useState<number | null>(null)

  const calculado = (['valor', 'litros', 'preco'] as const).find((c) => !ultimos.includes(c))!
  const triade = resolverTriade(campos, calculado)

  function editar(campo: CampoValor, texto: string) {
    setCampos((c) => ({ ...c, [campo]: texto }))
    setUltimos((u) => [campo, ...u.filter((x) => x !== campo)].slice(0, 2))
  }
  const exibir = (campo: CampoValor): string => {
    if (campo !== calculado) return campos[campo]
    if (!triade) return ''
    return campo === 'preco'
      ? paraCampo(triade.preco, 2, 3)
      : campo === 'litros'
        ? paraCampo(triade.litros, 1, 3)
        : paraCampo(triade.valor, 2, 2)
  }

  const odometro = odo === '' ? NaN : Number(odo)
  let erroOdo: string | null = null
  if (ultimo && Number.isFinite(odometro) && data >= ultimo.data && odometro <= ultimo.odometro && !editando) {
    erroOdo =
      odometro < ultimo.odometro
        ? `O odômetro é menor que o último registro (${km(ultimo.odometro)} km). Confira o valor.`
        : `O odômetro é igual ao último registro (${km(ultimo.odometro)} km). Confira o valor.`
  }

  const previsto =
    triade && base && tanque === 'cheio' && Number.isFinite(odometro) && odometro > base.odometro
      ? (odometro - base.odometro) / (base.litrosDesde + triade.litros)
      : null

  const pronto = Number.isFinite(odometro) && triade !== null && !erroOdo && data !== ''

  const resultado = estado.resultado
  if (resultado && escondido !== resultado.id) {
    const compara =
      resultado.kmPorL !== null && resultado.media12Meses !== null
        ? Math.round((resultado.kmPorL - resultado.media12Meses) * 10) / 10
        : null
    return (
      <div className="registro">
        <section className="cartao" aria-live="polite">
          <div className="rotulo">Abastecimento salvo. Consumo deste tanque</div>
          {resultado.kmPorL !== null ? (
            <div className="numero-linha">
              <span className="figure-xl acento">{formatarKmPorL(resultado.kmPorL)}</span>
              <span className="unidade">km/L</span>
            </div>
          ) : (
            <>
              <div className="numero-linha">
                <span className="figure-xl falta">—</span>
              </div>
              <p className="sub">
                {resultado.parcial
                  ? 'Tanque parcial: o consumo fecha no próximo tanque cheio.'
                  : 'Dados insuficientes: o consumo é calculado entre dois tanques cheios.'}
              </p>
            </>
          )}
          {compara !== null && (
            <p className="status" data-situacao={compara >= 0 ? 'ok' : 'proximo'}>
              {compara === 0
                ? 'Igual à média de 12 meses'
                : `${formatarKmPorL(Math.abs(compara))} ${compara > 0 ? 'acima' : 'abaixo'} da média de 12 meses`}
            </p>
          )}
        </section>
        {resultado.vencimento && (
          <section className="cartao">
            <div className="rotulo">Vencimento mais próximo</div>
            <div className="linha entre">
              <span className="titulo headline">{resultado.vencimento.descricao}</span>
              <span className="status" data-situacao={resultado.vencimento.situacao}>
                {resultado.vencimento.falta}
              </span>
            </div>
          </section>
        )}
        <div className="acao-fixa">
          <Link href="/" className="btn cheio">Concluir</Link>
          <button
            type="button"
            className="btn q cheio"
            onClick={() =>
              iniciar(async () => {
                await desfazerAbastecimento(resultado.id)
                setEscondido(resultado.id)
              })
            }
          >
            <Icone nome="desfazer" tamanho={20} />
            Desfazer e corrigir
          </button>
        </div>
      </div>
    )
  }

  return (
    <form action={acao} className="registro">
      {editando && <input type="hidden" name="id" value={editando.id} />}
      {tanque === 'cheio' && <input type="hidden" name="tanqueCheio" value="on" />}
      {triade && (
        <>
          <input type="hidden" name="valorPago" value={triade.valor.toFixed(2)} />
          <input type="hidden" name="litros" value={triade.litros.toFixed(3)} />
        </>
      )}

      <div className="campos">
        <Campo
          rotulo="Odômetro"
          erro={erroOdo}
          ajuda={
            ultimo
              ? `Último registro: ${km(ultimo.odometro)} km em ${formatarData(ultimo.data)}`
              : referencia !== null
                ? `Odômetro informado no início: ${km(referencia)} km`
                : undefined
          }
        >
          <span className={`entrada${erroOdo ? ' erro' : ''}`}>
            <input
              name="odometro"
              inputMode="numeric"
              autoComplete="off"
              placeholder={ultimo ? km(ultimo.odometro) : referencia !== null ? km(referencia) : '0'}
              value={odo}
              onChange={(e) => setOdo(e.target.value.replace(/\D/g, ''))}
              autoFocus
              required
            />
            <span className="u">km</span>
          </span>
        </Campo>

        <div className="campo">
          <span className="rotulo">Combustível</span>
          <Segmentado nome="tipo" rotulo="Combustível" opcoes={COMBUSTIVEIS} valor={tipo} onChange={setTipo} />
        </div>

        <div className="duas">
          <Campo rotulo="Valor pago">
            <span className={`entrada${calculado === 'valor' ? ' calc' : ''}`}>
              <span className="u">R$</span>
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                value={exibir('valor')}
                onChange={(e) => editar('valor', e.target.value)}
              />
            </span>
          </Campo>
          <Campo rotulo="Litros">
            <span className={`entrada${calculado === 'litros' ? ' calc' : ''}`}>
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,0"
                value={exibir('litros')}
                onChange={(e) => editar('litros', e.target.value)}
              />
              <span className="u">L</span>
            </span>
          </Campo>
        </div>

        <Campo rotulo="Preço por litro">
          <span className={`entrada${calculado === 'preco' ? ' calc' : ''}`}>
            <span className="u">R$</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="—"
              value={exibir('preco')}
              onChange={(e) => editar('preco', e.target.value)}
            />
            <span className="u">{calculado === 'preco' ? 'calculado' : '/ L'}</span>
          </span>
        </Campo>
        {calculado !== 'preco' && (
          <p className="ajuda">O campo {calculado === 'valor' ? 'Valor pago' : 'Litros'} está calculado a partir dos outros dois.</p>
        )}

        <div className="campo">
          <span className="rotulo">Tanque</span>
          <Segmentado
            nome="tanque"
            rotulo="Tanque"
            opcoes={[
              { valor: 'cheio', rotulo: 'Tanque cheio' },
              { valor: 'parcial', rotulo: 'Parcial' },
            ]}
            valor={tanque}
            onChange={setTanque}
          />
          <span className="ajuda">Parcial: o consumo é fechado no próximo tanque cheio.</span>
        </div>

        <Campo rotulo="Data">
          <span className="entrada">
            <input type="date" name="data" value={data} onChange={(e) => setData(e.target.value)} required />
          </span>
        </Campo>

        {previsto !== null && (
          <div className="previsao" aria-live="polite">
            <span className="rotulo">Consumo previsto do tanque</span>
            <span>
              <span className="figure-md acento">{formatarKmPorL(previsto)}</span>{' '}
              <span className="unidade">km/L</span>
            </span>
          </div>
        )}

        <Erros lista={estado.erros} />
        {estado.avisos.length > 0 && (
          <div className="aviso-form" role="alert">
            <ul>
              {estado.avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <label>
              <input type="checkbox" name="confirmado" /> Salvar mesmo assim
            </label>
          </div>
        )}
      </div>

      <div className="acao-fixa">
        <button type="submit" className="btn cheio" disabled={!pronto || pendente}>
          {pendente ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar abastecimento'}
        </button>
      </div>
    </form>
  )
}
