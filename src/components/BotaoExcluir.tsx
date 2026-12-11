'use client'

/** Botão de exclusão que pede confirmação antes de enviar a server action. */
export function BotaoExcluir({
  acao,
  descricao,
  discreto = false,
}: {
  acao: () => Promise<void>
  descricao: string
  /** Texto simples, para listas; o padrão é o botão secundário de largura total. */
  discreto?: boolean
}) {
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir ${descricao}? Não dá para desfazer.`)) e.preventDefault()
      }}
    >
      <button type="submit" className={discreto ? 'btn q sm' : 'btn s cheio'}>Excluir</button>
    </form>
  )
}
