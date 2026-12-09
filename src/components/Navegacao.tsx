import Link from 'next/link'

const itens = [
  ['/', 'Início'],
  ['/abastecimentos', 'Abastecimentos'],
  ['/despesas', 'Despesas'],
  ['/analises', 'Análises'],
  ['/vencimentos', 'Vencimentos'],
  ['/configuracoes', 'Configurações'],
] as const

export function Navegacao() {
  return (
    <nav className="nav">
      {itens.map(([href, rotulo]) => (
        <Link key={href} href={href}>{rotulo}</Link>
      ))}
    </nav>
  )
}
