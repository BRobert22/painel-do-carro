'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { listarCategorias } from '../../db/repos/categorias'
import {
  atualizarAbastecimento,
  criarAbastecimento,
  excluirAbastecimento,
  listarAbastecimentos,
} from '../../db/repos/abastecimentos'
import { atualizarDespesa, criarDespesa, listarDespesas } from '../../db/repos/despesas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { criarVencimento, listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { somarMeses } from '../../domain/vencimentos'
import { decidirAbastecimento, type EstadoForm } from '../../lib/abastecimento-form'
import { montarResultado } from '../../lib/abastecimento-resultado'
import { decidirDespesa, type EstadoDespesa } from '../../lib/despesa-form'
import { texto } from '../../lib/entrada'
import { hojeSaoPaulo } from '../../lib/formato'
import { regraProxima } from '../../lib/proxima'
import { COOKIE_TIPO } from '../../lib/tipo-registro'
import { decidirVencimento, type EstadoVencimento } from '../../lib/vencimento-form'

function revalidarTudo(): void {
  for (const p of ['/', '/historico', '/vencimentos', '/analises', '/registrar']) revalidatePath(p)
}

async function lembrarTipo(tipo: 'abastecimento' | 'despesa' | 'vencimento'): Promise<void> {
  ;(await cookies()).set(COOKIE_TIPO, tipo, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
}

export async function salvarAbastecimento(
  _estado: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  const [existentes, veiculo] = await Promise.all([listarAbastecimentos(), obterVeiculo()])
  const hoje = hojeSaoPaulo()
  const d = decidirAbastecimento(dados, existentes, {
    capacidadeTanqueL: veiculo.capacidadeTanqueL,
    hoje,
  })
  if (!d.gravar) return d.estado
  await lembrarTipo('abastecimento')
  if (d.editandoId !== null) {
    await atualizarAbastecimento(d.editandoId, d.gravar)
    revalidarTudo()
    redirect('/historico?salvo=abastecimento')
  }
  const criado = await criarAbastecimento(d.gravar)
  revalidarTudo()
  const [todos, vencimentos] = await Promise.all([listarAbastecimentos(), listarVencimentosAbertos()])
  return { ...d.estado, resultado: montarResultado(todos, criado, vencimentos, hoje) }
}

/** "Desfazer e corrigir": remove o abastecimento recém-salvo para o formulário voltar preenchido. */
export async function desfazerAbastecimento(id: number): Promise<void> {
  await excluirAbastecimento(id)
  revalidarTudo()
}

export async function removerAbastecimento(id: number): Promise<void> {
  await excluirAbastecimento(id)
  revalidarTudo()
  redirect('/historico')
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
    const categoria = ativas.find((c) => c.id === d.gravar!.categoriaId)
    const regra = categoria ? regraProxima(categoria.nome) : null
    if (texto(dados.get('agendar')) !== '' && categoria && regra) {
      const { data, odometro, descricao, valor } = d.gravar
      const dataAlvo = regra.meses !== null ? somarMeses(data, regra.meses) : null
      const odometroAlvo = regra.km !== null && odometro !== null ? odometro + regra.km : null
      if (dataAlvo === null && odometroAlvo === null) {
        return {
          erros: ['Informe o odômetro para agendar a próxima por quilometragem, ou desligue a opção.'],
          valores: d.estado.valores,
        }
      }
      await criarDespesa(d.gravar)
      await criarVencimento({
        descricao,
        categoria: categoria.nome,
        dataAlvo,
        odometroAlvo,
        recorrente: true,
        intervaloMeses: regra.meses,
        intervaloKm: odometro !== null ? regra.km : null,
        valorEstimado: valor,
      })
      await lembrarTipo('despesa')
      revalidarTudo()
      redirect('/vencimentos?salvo=agendado')
    }
    await criarDespesa(d.gravar)
  }
  await lembrarTipo('despesa')
  revalidarTudo()
  redirect('/historico?salvo=despesa')
}

export async function salvarVencimento(
  _estado: EstadoVencimento,
  dados: FormData,
): Promise<EstadoVencimento> {
  const d = decidirVencimento(dados, await listarCategorias())
  if (!d.gravar) return d.estado
  await criarVencimento(d.gravar)
  await lembrarTipo('vencimento')
  revalidarTudo()
  redirect('/vencimentos?salvo=vencimento')
}
