import { Icone } from './Icone'

const TEXTOS: Record<string, string> = {
  abastecimento: 'Abastecimento salvo.',
  despesa: 'Despesa salva.',
  vencimento: 'Vencimento salvo.',
  troca: 'Manutenção salva.',
  agendado: 'Despesa salva e próximo vencimento agendado.',
  concluido: 'Vencimento concluído.',
}

/** Aviso curto após salvar, lido do parâmetro `salvo` da URL. */
export function Confirmacao({ salvo }: { salvo?: string }) {
  const texto = salvo ? TEXTOS[salvo] : undefined
  if (!texto) return null
  return (
    <p className="confirmacao" role="status">
      <span className="linha">
        <Icone nome="ok" tamanho={20} />
        {texto}
      </span>
    </p>
  )
}
