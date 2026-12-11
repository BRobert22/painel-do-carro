import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'standalone',
  // Rotas das telas anteriores seguem funcionando para quem tem o app nos favoritos.
  async redirects() {
    return [
      { source: '/abastecimentos', destination: '/historico?filtro=abastecimentos', permanent: true },
      { source: '/despesas', destination: '/historico?filtro=despesas', permanent: true },
      { source: '/configuracoes', destination: '/ajustes', permanent: true },
    ]
  },
}

export default config
