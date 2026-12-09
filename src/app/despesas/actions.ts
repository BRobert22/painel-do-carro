'use server'

import { revalidatePath } from 'next/cache'
import { listarCategorias } from '../../db/repos/categorias'
import { atualizarDespesa, criarDespesa, excluirDespesa, listarDespesas } from '../../db/repos/despesas'
import { decidirDespesa, type EstadoDespesa } from '../../lib/despesa-form'
import { texto } from '../../lib/entrada'

function revalidarDespesas(): void {
  for (const p of ['/despesas', '/configuracoes', '/', '/analises']) revalidatePath(p)
}

export async function salvarDespesa(_estado: EstadoDespesa, dados: FormData): Promise<EstadoDespesa> {
  const idTxt = texto(dados.get('id'))
  const [ativas, existentes] = await Promise.all([listarCategorias(), listarDespesas()])
  const validas = ativas.map((c) => c.id)
  // Ao editar, a categoria atual continua válida mesmo se foi desativada depois.
  const atual = idTxt !== '' ? existentes.find((d) => d.id === Number(idTxt)) : undefined
  if (atual) validas.push(atual.categoriaId)
  const d = decidirDespesa(dados, validas)
  if (!d.gravar) return d.estado
  if (d.editandoId !== null) {
    if (!atual) return { erros: ['Despesa não encontrada.'], valores: d.estado.valores }
    await atualizarDespesa(d.editandoId, d.gravar)
  } else {
    await criarDespesa(d.gravar)
  }
  revalidarDespesas()
  return d.estado
}

export async function removerDespesa(id: number): Promise<void> {
  await excluirDespesa(id)
  revalidarDespesas()
}
