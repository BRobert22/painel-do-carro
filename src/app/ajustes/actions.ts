'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  criarCategoria,
  desativarCategoria,
  ehNomeDuplicado,
  reativarCategoria,
  renomearCategoria,
} from '../../db/repos/categorias'
import {
  atualizarPeca,
  criarPeca,
  desativarPeca,
  reativarPeca,
} from '../../db/repos/pecas'
import { atualizarVeiculo } from '../../db/repos/veiculo'
import {
  decidirCategoria,
  decidirVeiculo,
  type EstadoCategoria,
  type EstadoVeiculo,
} from '../../lib/configuracoes-form'
import { hojeSaoPaulo } from '../../lib/formato'
import { decidirPeca, type EstadoPeca } from '../../lib/peca-form'

function revalidarTudo(): void {
  for (const p of ['/ajustes', '/historico', '/', '/analises', '/registrar', '/pecas']) revalidatePath(p)
}

export async function salvarVeiculo(_e: EstadoVeiculo, dados: FormData): Promise<EstadoVeiculo> {
  const anoMaximo = Number(hojeSaoPaulo().slice(0, 4)) + 1
  const d = decidirVeiculo(dados, anoMaximo)
  if (!d.gravar) return d.estado
  await atualizarVeiculo(d.gravar)
  revalidarTudo()
  return d.estado
}

/** Cria (sem id) ou renomeia (com id) uma categoria. */
export async function salvarCategoria(_e: EstadoCategoria, dados: FormData): Promise<EstadoCategoria> {
  const d = decidirCategoria(dados)
  if (d.nome === null) return d.estado
  try {
    if (d.id !== null) await renomearCategoria(d.id, d.nome)
    else await criarCategoria(d.nome)
  } catch (e) {
    if (ehNomeDuplicado(e)) return { erros: ['Já existe uma categoria com esse nome.'], nome: d.nome }
    throw e
  }
  revalidarTudo()
  return d.estado
}

export async function desativarCategoriaAction(id: number): Promise<void> {
  await desativarCategoria(id)
  revalidarTudo()
}

export async function reativarCategoriaAction(id: number): Promise<void> {
  await reativarCategoria(id)
  revalidarTudo()
}

/** Primeiro uso: grava nome e odômetro atual e segue para o primeiro abastecimento. */
export async function iniciarVeiculo(e: EstadoVeiculo, dados: FormData): Promise<EstadoVeiculo> {
  const estado = await salvarVeiculo(e, dados)
  if (!estado.ok) return estado
  redirect('/registrar')
}

/** Cria (sem id) ou atualiza (com id) uma peça. */
export async function salvarPeca(_e: EstadoPeca, dados: FormData): Promise<EstadoPeca> {
  const d = decidirPeca(dados)
  if (!d.gravar) return d.estado
  const { id, ...n } = d.gravar
  try {
    if (id !== null) await atualizarPeca(id, n)
    else await criarPeca(n)
  } catch (e) {
    if (ehNomeDuplicado(e)) return { erros: ['Já existe uma peça com esse nome.'], valores: d.estado.valores }
    throw e
  }
  revalidarTudo()
  return d.estado
}

export async function desativarPecaAction(id: number): Promise<void> {
  await desativarPeca(id)
  revalidarTudo()
}

export async function reativarPecaAction(id: number): Promise<void> {
  await reativarPeca(id)
  revalidarTudo()
}
