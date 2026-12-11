/** Conjunto único de ícones de linha (grade 24px, traço 1,75px, currentColor). */
const CAMINHOS = {
  inicio: 'M3.5 11 12 4l8.5 7M5.5 9.8V20h13V9.8',
  historico: 'M8 6.5h12M8 12h12M8 17.5h12M4 6.5v.01M4 12v.01M4 17.5v.01',
  vencimentos: 'M4 6.5h16V20H4zM4 10.5h16M8 3.5v4M16 3.5v4',
  analises: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6',
  registrar: 'M12 5v14M5 12h14',
  combustivel:
    'M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M4 20h11M7.5 8h4.5M14 9.5l2.3 1.5c.5.3.7.8.7 1.3V16a1.5 1.5 0 0 0 3 0v-5.5L17.5 7',
  manutencao:
    'M15 5.5a4 4 0 0 0-3.5 5.2L4.8 17.4a2 2 0 0 0 2.8 2.8l6.7-6.7A4 4 0 0 0 19.5 9L17 11.5 14 10.5 13 7.5z',
  despesa: 'M6 3.5h12V21l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5zM9 8h6M9 12h6',
  seguro: 'M12 3.5 5 6v5.5c0 4.2 2.8 7.3 7 9 4.2-1.7 7-4.8 7-9V6z',
  documento: 'M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M9.5 12h5M9.5 15.5h5',
  aviso: 'M12 4 3.5 19h17zM12 10v4M12 16.5v.01',
  odometro: 'M4.5 17a8.5 8.5 0 1 1 15 0M12 13l3.5-4.5',
  carro:
    'M4 16.5V12l2-5h12l2 5v4.5M4 12h16M6.5 16.5v2M17.5 16.5v2M7.5 14.5v.01M16.5 14.5v.01',
  repetir:
    'M4 11a6 6 0 0 1 6-6h8M15 2.5 18 5l-3 2.5M20 13a6 6 0 0 1-6 6H6M9 21.5 6 19l3-2.5',
  baixar: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14',
  pecas:
    'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 5v4M7 15v4',
  claro:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4',
  escuro: 'M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  seta: 'M9.5 6l6 6-6 6',
  fechar: 'M6 6l12 12M18 6 6 18',
  desfazer: 'M9 7 4.5 11.5 9 16M5 11.5h9a5 5 0 0 1 0 10h-2',
  subir: 'M12 19V6M6.5 11.5 12 6l5.5 5.5',
  descer: 'M12 5v13M6.5 12.5 12 18l5.5-5.5',
  mais: 'M6 12v.01M12 12v.01M18 12v.01',
} as const

export type NomeIcone = keyof typeof CAMINHOS

export function Icone({ nome, tamanho = 22 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      className="icone"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={CAMINHOS[nome]} />
    </svg>
  )
}
