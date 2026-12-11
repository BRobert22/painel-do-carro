'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  excluirVencimento,
  marcarComoPago,
  VencimentoIndisponivelError,
} from '../../db/repos/vencimentos'
import { decidirPagamento, type EstadoPagamento } from '../../lib/vencimento-form'

function revalidarVencimentos(): void {
  for (const p of ['/vencimentos', '/historico', '/', '/analises']) revalidatePath(p)
}

export async function pagarVencimento(
  _estado: EstadoPagamento,
  dados: FormData,
): Promise<EstadoPagamento> {
  const d = decidirPagamento(dados)
  if (!d.gravar || d.vencimentoId === null) return d.estado
  try {
    await marcarComoPago(d.vencimentoId, d.gravar)
  } catch (e) {
    const esperado = e instanceof VencimentoIndisponivelError
    if (!esperado) console.error('Falha ao registrar o pagamento do vencimento', e)
    return {
      erros: [
        esperado
          ? 'Não foi possível registrar o pagamento (vencimento inexistente ou já pago).'
          : 'Não foi possível registrar o pagamento. Tente novamente.',
      ],
      valores: {
        data: d.gravar.data,
        odometro: String(d.gravar.odometro),
        valor: String(d.gravar.valor),
      },
    }
  }
  revalidarVencimentos()
  redirect('/vencimentos?salvo=concluido')
}

export async function removerVencimento(id: number): Promise<void> {
  await excluirVencimento(id)
  revalidarVencimentos()
}
