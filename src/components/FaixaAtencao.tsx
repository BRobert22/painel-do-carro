import Link from 'next/link'
import type { ItemAtencao } from '../lib/pecas-view'

/** `limite` corta a lista (Início); sem ele mostra tudo (Peças). */
export function FaixaAtencao({ itens, limite }: { itens: ItemAtencao[]; limite?: number }) {
  const visiveis = limite === undefined ? itens : itens.slice(0, limite)
  return (
    <section aria-label="Atenção" className="cartao faixa-atencao">
      <div className="linha entre">
        <h2 className="headline">{itens.length === 0 ? 'Nada para vencer agora' : 'Atenção'}</h2>
        <Link href="/vencimentos" className="btn sm q">Ver vencimentos</Link>
      </div>
      {itens.length > 0 && (
        <ul>
          {visiveis.map((i) => {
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
                  // ?abrir deixa a linha da peça aberta; o #peca rola até ela.
                  <Link href={`/pecas?abrir=${i.id}#peca-${i.id}`} className="li">{corpo}</Link>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {limite !== undefined && itens.length > limite && (
        <p className="sub" style={{ marginTop: 8 }}>
          +{itens.length - limite} em <Link href="/pecas">Peças</Link>
        </p>
      )}
    </section>
  )
}
