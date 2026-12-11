import '@fontsource/figtree/400.css'
import '@fontsource/figtree/600.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Casca } from '../components/Casca'
import './globals.css'

export const metadata: Metadata = { title: 'Painel do Carro' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

// Aplica o tema antes da pintura: 'claro' e 'escuro' são escolhas manuais; sem escolha, segue o sistema.
const SCRIPT_TEMA = `try{var t=localStorage.getItem('tema');var d=t==='escuro'||(t!=='claro'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <Casca>{children}</Casca>
      </body>
    </html>
  )
}
