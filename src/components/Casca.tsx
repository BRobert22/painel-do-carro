'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { Icone, type NomeIcone } from './Icone'

const AREAS: { href: string; rotulo: string; icone: NomeIcone }[] = [
  { href: '/', rotulo: 'Início', icone: 'inicio' },
  { href: '/historico', rotulo: 'Histórico', icone: 'historico' },
  { href: '/vencimentos', rotulo: 'Vencimentos', icone: 'vencimentos' },
  { href: '/analises', rotulo: 'Análises', icone: 'analises' },
]

function ativa(caminho: string, href: string): boolean {
  return href === '/' ? caminho === '/' : caminho === href || caminho.startsWith(`${href}/`)
}

/** Navegação do celular (barra de abas) e do desktop (menu lateral) em torno do conteúdo. */
export function Casca({ children }: { children: ReactNode }) {
  const caminho = usePathname()
  const rota = caminho.startsWith('/registrar') ? 'registrar' : undefined
  const atual = (href: string) => (ativa(caminho, href) ? ('page' as const) : undefined)

  return (
    <div className="app" data-rota={rota}>
      <aside className="lateral" aria-label="Menu principal">
        <div className="marca">Painel do Carro</div>
        <Link href="/registrar" className="btn sm">
          <Icone nome="registrar" tamanho={20} />
          Registrar
        </Link>
        {AREAS.map((a) => (
          <Link key={a.href} href={a.href} className="menu" aria-current={atual(a.href)}>
            <Icone nome={a.icone} tamanho={20} />
            {a.rotulo}
          </Link>
        ))}
        <Link href="/pecas" className="menu" aria-current={atual('/pecas')}>
          <Icone nome="pecas" tamanho={20} />
          Peças
        </Link>
        <div className="espaco" />
        <Link href="/ajustes" className="menu" aria-current={atual('/ajustes')}>
          <Icone nome="ajustes" tamanho={20} />
          Ajustes
        </Link>
      </aside>

      <main className="pagina">{children}</main>

      <nav className="abas" aria-label="Navegação principal">
        {AREAS.slice(0, 2).map((a) => (
          <Link key={a.href} href={a.href} className="aba" aria-current={atual(a.href)}>
            <Icone nome={a.icone} />
            {a.rotulo}
          </Link>
        ))}
        <Link href="/registrar" className="aba registrar" aria-label="Registrar">
          <span className="fab">
            <Icone nome="registrar" tamanho={24} />
          </span>
        </Link>
        {AREAS.slice(2).map((a) => (
          <Link key={a.href} href={a.href} className="aba" aria-current={atual(a.href)}>
            <Icone nome={a.icone} />
            {a.rotulo}
          </Link>
        ))}
      </nav>
    </div>
  )
}
