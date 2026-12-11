import Link from 'next/link'
import type { ItemAtencao } from '../lib/pecas-view'

export function FaixaAtencao({ itens }: { itens: ItemAtencao[] }) {
  return (
    <section aria-label="Atenção" className="cartao faixa-atencao">
      <div className="linha entre">
        <h2 className="headline">{itens.length === 0 ? 'Nada para vencer agora' : 'Atenção'}</h2>
        <Link href="/vencimentos" className="btn sm q">Ver vencimentos</Link>
      </div>
      {itens.length > 0 && (
        <ul>
          {itens.map((i) => {
            const pct = i.progresso === null ? null : Math.round(Math.min(1, i.progresso) * 100)
            const corpo = (
              <>
                <span className="cresce">
                  <span className="titulo">
                    {i.nome} <span className="etiqueta">{i.origem === 'peca' ? 'Peça' : 'Vencimento'}</span>
                  </span>
                  <span className="sub" style={{ display: 'block' }}>{i.texto}</span>
                  {pct !== null && (
                    <span
                      className="barra"
                      data-situacao={i.situacao}
                      style={{ display: 'block', marginTop: 6 }}
                      role="img"
                      aria-label={`${pct}% consumido`}
                    >
                      <i style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </span>
              </>
            )
            return (
              <li key={`${i.origem}-${i.id}`}>
                {i.origem === 'vencimento' ? (
                  <Link href="/vencimentos" className="li">{corpo}</Link>
                ) : (
                  <a href={`#peca-${i.id}`} className="li">{corpo}</a>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
