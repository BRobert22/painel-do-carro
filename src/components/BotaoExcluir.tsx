'use client'

/** Botão de exclusão que pede confirmação antes de enviar a server action. */
export function BotaoExcluir({
  acao,
  descricao,
}: {
  acao: () => Promise<void>
  descricao: string
}) {
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir ${descricao}? Não dá para desfazer.`)) e.preventDefault()
      }}
    >
      <button type="submit" className="perigo">Excluir</button>
    </form>
  )
}
