'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { excluirDespesa } from '../../db/repos/despesas'

export async function removerDespesa(id: number): Promise<void> {
  await excluirDespesa(id)
  for (const p of ['/', '/historico', '/analises']) revalidatePath(p)
  redirect('/historico')
}
