import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Controle de Veículo',
    short_name: 'Veículo',
    start_url: '/',
    display: 'standalone',
    lang: 'pt-BR',
    theme_color: '#0f766e',
    background_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
