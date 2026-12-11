import Link from 'next/link'
import { Icone, type NomeIcone } from './Icone'

/** Diz o que falta, por que importa e a única ação seguinte. */
export function EstadoVazio({
  icone,
  titulo,
  texto,
  acao,
}: {
  icone: NomeIcone
  titulo: string
  texto: string
  acao?: { href: string; rotulo: string }
}) {
  return (
    <section className="cartao vazio">
      <div className="anel">
        <Icone nome={icone} tamanho={28} />
      </div>
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {acao && (
        <Link href={acao.href} className="btn">
          {acao.rotulo}
        </Link>
      )}
    </section>
  )
}
