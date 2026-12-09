'use server'

import { revalidatePath } from 'next/cache'
import {
  atualizarAbastecimento,
  criarAbastecimento,
  excluirAbastecimento,
  listarAbastecimentos,
} from '../../db/repos/abastecimentos'
import { obterVeiculo } from '../../db/repos/veiculo'
import { decidirAbastecimento, type EstadoForm } from '../../lib/abastecimento-form'
import { hojeSaoPaulo } from '../../lib/formato'

export async function salvarAbastecimento(
  _estado: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  const [existentes, veiculo] = await Promise.all([listarAbastecimentos(), obterVeiculo()])
  const d = decidirAbastecimento(dados, existentes, {
    capacidadeTanqueL: veiculo.capacidadeTanqueL,
    hoje: hojeSaoPaulo(),
  })
  if (!d.gravar) return d.estado
  if (d.editandoId !== null) await atualizarAbastecimento(d.editandoId, d.gravar)
  else await criarAbastecimento(d.gravar)
  revalidatePath('/abastecimentos')
  return d.estado
}

export async function removerAbastecimento(id: number): Promise<void> {
  await excluirAbastecimento(id)
  revalidatePath('/abastecimentos')
}
