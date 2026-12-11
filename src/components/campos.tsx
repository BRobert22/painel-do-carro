import type { ReactNode } from 'react'
import { Icone } from './Icone'

export interface Opcao {
  valor: string
  rotulo: string
}

/** Controle segmentado (2 a 3 opções) feito de radios nativos. */
export function Segmentado({
  nome,
  rotulo,
  opcoes,
  valor,
  onChange,
  padrao,
}: {
  nome: string
  rotulo: string
  opcoes: Opcao[]
  valor?: string
  onChange?: (v: string) => void
  padrao?: string
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <label key={o.valor}>
          <input
            type="radio"
            name={nome}
            value={o.valor}
            {...(valor !== undefined
              ? { checked: valor === o.valor, onChange: () => onChange?.(o.valor) }
              : { defaultChecked: padrao === o.valor })}
          />
          <span>{o.rotulo}</span>
        </label>
      ))}
    </div>
  )
}

/** Lista de erros: ícone mais texto, nunca só a cor. */
export function Erros({ lista }: { lista: string[] }) {
  if (lista.length === 0) return null
  return (
    <ul className="erros" role="alert">
      {lista.map((e) => (
        <li key={e} className="erro-texto">
          <Icone nome="aviso" tamanho={16} />
          <span>{e}</span>
        </li>
      ))}
    </ul>
  )
}

export function Campo({
  rotulo,
  ajuda,
  erro,
  children,
}: {
  rotulo: string
  ajuda?: ReactNode
  erro?: string | null
  children: ReactNode
}) {
  return (
    <label className="campo">
      <span className="rotulo">{rotulo}</span>
      {children}
      {erro ? (
        <span className="erro-texto" role="alert">
          <Icone nome="aviso" tamanho={16} />
          <span>{erro}</span>
        </span>
      ) : ajuda ? (
        <span className="ajuda">{ajuda}</span>
      ) : null}
    </label>
  )
}
