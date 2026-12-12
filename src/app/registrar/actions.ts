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
import { criarPeca, listarPecas, reativarPeca, type PecaCadastro } from '../../db/repos/pecas'
import { atualizarTroca, criarTroca, excluirTroca, listarTrocas } from '../../db/repos/trocas'
import { obterVeiculo } from '../../db/repos/veiculo'
import { concluirVencimentosAbertos, criarVencimento, listarVencimentosAbertos } from '../../db/repos/vencimentos'
import { CATALOGO_PECAS, normalizarNome } from '../../domain/catalogo-pecas'
import { estimarOdometro } from '../../domain/odometro-estimado'
import { somarMeses } from '../../domain/vencimentos'
import { decidirAbastecimento, type EstadoForm } from '../../lib/abastecimento-form'
import { montarResultado } from '../../lib/abastecimento-resultado'
import { decidirDespesa, type EstadoDespesa } from '../../lib/despesa-form'
import { texto } from '../../lib/entrada'
import { hojeSaoPaulo } from '../../lib/formato'
import { regraProxima } from '../../lib/proxima'
import { COOKIE_TIPO } from '../../lib/tipo-registro'
import { decidirTroca, ecoarTroca, type EstadoTroca, type ValoresTroca } from '../../lib/troca-form'
import { decidirVencimento, type EstadoVencimento } from '../../lib/vencimento-form'

function revalidarTudo(): void {
  for (const p of ['/', '/historico', '/vencimentos', '/analises', '/registrar', '/pecas']) revalidatePath(p)
}

async function lembrarTipo(tipo: 'abastecimento' | 'despesa' | 'vencimento' | 'manutencao'): Promise<void> {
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

const semAcento = normalizarNome

/** Peça pelo nome: reaproveita a que já existe (reativando se preciso) ou cria, com grupo e vida útil do catálogo. */
async function resolverPeca(nome: string): Promise<{ id: number; peca: PecaCadastro }> {
  const todas = await listarPecas(true)
  const existente = todas.find((p) => normalizarNome(p.nome) === normalizarNome(nome))
  if (existente) {
    if (!existente.ativa) await reativarPeca(existente.id)
    return { id: existente.id, peca: existente }
  }
  const sugerida = CATALOGO_PECAS.find((c) => normalizarNome(c.nome) === normalizarNome(nome))
  const criada = await criarPeca({
    nome: sugerida?.nome ?? nome,
    vidaUtilKm: sugerida?.vidaUtilKm ?? null,
    vidaUtilMeses: sugerida?.vidaUtilMeses ?? null,
    grupo: sugerida?.grupo ?? 'Outros',
  })
  return { id: criada.id, peca: criada }
}

/** Manutenção: com peça vira uma troca (acompanhada em Peças); sem peça, uma despesa de Manutenção. */
export async function salvarManutencao(_estado: EstadoTroca, dados: FormData): Promise<EstadoTroca> {
  const [pecas, trocas, categorias, abastecimentos] = await Promise.all([
    listarPecas(),
    listarTrocas(),
    listarCategorias(),
    listarAbastecimentos(),
  ])
  const manutencao = categorias.find((c) => semAcento(c.nome) === 'manutencao')
  const eco = ecoarTroca(dados)

  if (eco.pecaId === '' && eco.pecaNome.trim() === '' && eco.id === '') {
    return salvarManutencaoSemPeca(dados, manutencao?.id ?? null, eco)
  }

  const idTxt = texto(dados.get('id'))
  // Ao editar, a peça atual continua válida mesmo se foi desativada depois.
  const atual = idTxt !== '' ? trocas.find((t) => t.id === Number(idTxt)) : undefined
  const validas = pecas.map((p) => p.id)
  if (atual) validas.push(atual.pecaId)
  const d = decidirTroca(dados, validas, (data) => estimarOdometro(data, abastecimentos))
  if (!d.gravar) return d.estado
  if (d.editandoId !== null && !atual) return { erros: ['Troca não encontrada.'], valores: d.estado.valores }

  if (d.gravar.valor !== null && !manutencao) {
    return {
      erros: ['Cadastre a categoria Manutenção para lançar o valor da manutenção.'],
      valores: d.estado.valores,
    }
  }
  const categoriaId = manutencao?.id ?? 0
  let pecaCadastro: PecaCadastro | undefined = pecas.find((p) => p.id === d.gravar!.pecaId)
  const gravar = { ...d.gravar }
  if (d.novaPeca !== null) {
    const r = await resolverPeca(d.novaPeca)
    gravar.pecaId = r.id
    pecaCadastro = r.peca
  }

  if (d.editandoId !== null) {
    await atualizarTroca(d.editandoId, gravar, categoriaId)
  } else {
    const { data, odometro, valor } = gravar
    await criarTroca(gravar, categoriaId)
    // A troca cumpre o vencimento aberto da mesma peça; o próximo (se agendado) o substitui.
    if (pecaCadastro) await concluirVencimentosAbertos(`Troca: ${pecaCadastro.nome}`, gravar.pecaId)
    const peca = pecaCadastro
    if (d.agendar && peca && (peca.vidaUtilKm !== null || peca.vidaUtilMeses !== null)) {
      await criarVencimento({
        descricao: `Troca: ${peca.nome}`,
        categoria: manutencao?.nome ?? 'Manutenção',
        dataAlvo: peca.vidaUtilMeses !== null ? somarMeses(data, peca.vidaUtilMeses) : null,
        odometroAlvo: peca.vidaUtilKm !== null ? odometro + peca.vidaUtilKm : null,
        recorrente: true,
        intervaloMeses: peca.vidaUtilMeses,
        intervaloKm: peca.vidaUtilKm,
        valorEstimado: valor,
        pecaId: gravar.pecaId,
      })
    }
  }
  await lembrarTipo('manutencao')
  revalidarTudo()
  redirect('/pecas?salvo=troca')
}

async function salvarManutencaoSemPeca(
  dados: FormData,
  manutencaoId: number | null,
  eco: ValoresTroca,
): Promise<EstadoTroca> {
  const volta = (erros: string[]): EstadoTroca => ({ erros, valores: eco })
  if (manutencaoId === null) return volta(['Cadastre a categoria Manutenção para lançar manutenções.'])
  const comoDespesa = new FormData()
  comoDespesa.set('categoriaId', String(manutencaoId))
  comoDespesa.set('data', eco.data)
  comoDespesa.set('descricao', texto(dados.get('descricao')))
  comoDespesa.set('valor', eco.valor)
  comoDespesa.set('parcelas', eco.parcelas)
  comoDespesa.set('odometro', eco.odometro)
  const d = decidirDespesa(comoDespesa, [manutencaoId])
  if (!d.gravar) return volta(d.estado.erros.map((e) => e.replace('Escolha uma categoria.', 'Escolha uma peça ou descreva a manutenção.')))
  await criarDespesa(d.gravar)
  await lembrarTipo('manutencao')
  revalidarTudo()
  redirect('/historico?salvo=despesa')
}

export async function removerTroca(id: number): Promise<void> {
  await excluirTroca(id)
  revalidarTudo()
  redirect('/pecas')
}
