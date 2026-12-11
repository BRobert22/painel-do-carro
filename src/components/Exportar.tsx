'use client'

import { useState } from 'react'
import { Icone } from './Icone'
import { Segmentado } from './campos'

type Conjunto = 'abastecimentos' | 'despesas' | 'vencimentos'
type Periodo = '12m' | 'ano' | 'tudo'

const CONJUNTOS: { valor: Conjunto; rotulo: string }[] = [
  { valor: 'abastecimentos', rotulo: 'Abastecimentos' },
  { valor: 'despesas', rotulo: 'Despesas' },
  { valor: 'vencimentos', rotulo: 'Vencimentos' },
]
const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: '12m', rotulo: '12 meses' },
  { valor: 'ano', rotulo: 'Este ano' },
  { valor: 'tudo', rotulo: 'Tudo' },
]

/** `linhas[conjunto][periodo]`: número de linhas de cada arquivo possível. */
export function Exportar({ linhas }: { linhas: Record<Conjunto, Record<Periodo, number>> }) {
  const [conjunto, setConjunto] = useState<Conjunto>('abastecimentos')
  const [periodo, setPeriodo] = useState<Periodo>('12m')
  // Vencimentos em aberto não dependem de período.
  const efetivo = conjunto === 'vencimentos' ? 'tudo' : periodo
  const n = linhas[conjunto][efetivo]
  const arquivo = `${conjunto}${efetivo === 'tudo' ? '' : `-${efetivo}`}.csv`

  return (
    <div className="cartao formulario">
      <div className="campo">
        <span className="rotulo" style={{ fontWeight: 600, color: 'var(--ink)' }}>Conjunto</span>
        <Segmentado nome="conjunto" rotulo="Conjunto" opcoes={CONJUNTOS} valor={conjunto} onChange={(v) => setConjunto(v as Conjunto)} />
      </div>
      {conjunto !== 'vencimentos' ? (
        <div className="campo">
          <span className="rotulo" style={{ fontWeight: 600, color: 'var(--ink)' }}>Período</span>
          <Segmentado nome="periodo" rotulo="Período" opcoes={PERIODOS} valor={periodo} onChange={(v) => setPeriodo(v as Periodo)} />
        </div>
      ) : (
        <p className="ajuda">Vencimentos em aberto, sem filtro de período.</p>
      )}
      <div className="linha entre">
        <span>
          <span className="headline">{arquivo}</span>
          <span className="sub" style={{ display: 'block' }}>
            {n} {n === 1 ? 'linha' : 'linhas'}. Datas dd/mm/aaaa, vírgula decimal e ponto e vírgula, para abrir no Excel.
          </span>
        </span>
      </div>
      <a
        className={`btn cheio${n === 0 ? ' off' : ''}`}
        href={`/api/exportar/${conjunto}?periodo=${efetivo}`}
        download
        aria-disabled={n === 0}
      >
        <Icone nome="baixar" tamanho={20} />
        Baixar CSV
      </a>
    </div>
  )
}
