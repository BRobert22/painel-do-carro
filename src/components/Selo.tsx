import { textoSelo, type Veredito } from '../lib/veredito'

export function Selo({ veredito, tipo, prefixo = '' }: { veredito: Veredito; tipo: 'custo' | 'media'; prefixo?: string }) {
  return (
    <span className="selo" data-situacao={veredito.situacao}>
      {prefixo}
      {textoSelo(veredito, tipo)}
    </span>
  )
}
