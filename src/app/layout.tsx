import type { ReactNode } from 'react'
import { Navegacao } from '../components/Navegacao'
import './globals.css'

export const metadata = { title: 'Controle de Veículo' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Navegacao />
        <main className="conteudo">{children}</main>
      </body>
    </html>
  )
}
