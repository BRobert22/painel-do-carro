import type { NovaTroca } from '../db/repos/trocas'
import type { Estimativa } from '../domain/odometro-estimado'
import { dataValida, lerNumero, texto } from './entrada'

export interface ValoresTroca {
  id: string
  pecaId: string
  /** Nome digitado ou escolhido do catálogo para uma peça que ainda não existe. */
  pecaNome: string
  data: string
  odometro: string
  odometroEstimado: boolean
  valor: string
  parcelas: string
  observacao: string
  codigo: string
}

export interface EstadoTroca {
  erros: string[]
  /** Valores digitados, devolvidos quando não gravou. */
  valores?: ValoresTroca
}

export interface DecisaoTroca {
  estado: EstadoTroca
  gravar: NovaTroca | null
  /** Nome da peça a criar antes de gravar (então `gravar.pecaId` vale 0). */
  novaPeca: string | null
  editandoId: number | null
  agendar: boolean
}

export function ecoarTroca(dados: FormData): ValoresTroca {
  return {
    id: texto(dados.get('id')),
    pecaId: texto(dados.get('pecaId')),
    pecaNome: texto(dados.get('pecaNome')),
    data: texto(dados.get('data')),
    odometro: texto(dados.get('odometro')),
    odometroEstimado: texto(dados.get('odometroEstimado')) === '1',
    valor: texto(dados.get('valor')),
    parcelas: texto(dados.get('parcelas')),
    observacao: texto(dados.get('observacao')),
    codigo: texto(dados.get('codigo')),
  }
}

/**
 * `pecasValidas`: ids que podem receber trocas (ativas + a atual da troca em edição).
 * `estimar`: km provável numa data, a partir dos abastecimentos; usado quando o km vem vazio.
 */
export function decidirTroca(
  dados: FormData,
  pecasValidas: number[],
  estimar?: (data: string) => Estimativa | null,
): DecisaoTroca {
  const erros: string[] = []
  const valores = ecoarTroca(dados)
  let pecaId = Number(valores.pecaId)
  let novaPeca: string | null = null
  if (valores.pecaId === '' && valores.pecaNome.trim() !== '') {
    novaPeca = valores.pecaNome.trim()
    pecaId = 0
  } else if (!Number.isInteger(pecaId) || !pecasValidas.includes(pecaId)) {
    erros.push('Escolha uma peça.')
  }
  const data = valores.data
  const dataOk = dataValida(data)
  if (!dataOk) erros.push('Informe uma data válida.')

  const estimativa = dataOk && estimar ? estimar(data) : null
  let odometro = 0
  let odometroEstimado = false
  if (valores.odometro.trim() === '') {
    if (estimativa) {
      odometro = estimativa.odometro
      odometroEstimado = true
    } else {
      erros.push('Informe o km da troca: não há abastecimentos antes e depois dessa data para estimar.')
    }
  } else {
    odometro = lerNumero(dados.get('odometro'))
    if (!Number.isInteger(odometro) || odometro < 0 || odometro > 2_000_000_000) {
      erros.push('Informe o km da troca (número inteiro).')
    } else if (valores.odometroEstimado && estimativa && odometro === estimativa.odometro) {
      odometroEstimado = true
    }
  }

  let valor: number | null = null
  if (valores.valor.trim() !== '') {
    const v = lerNumero(dados.get('valor'))
    if (!(v > 0) || !Number.isFinite(v)) erros.push('O valor deve ser maior que zero.')
    else if (v >= 100_000_000) erros.push('Valor grande demais.')
    else valor = Math.round(v * 100) / 100
  }
  let parcelas = 1
  if (valores.parcelas.trim() !== '') {
    parcelas = lerNumero(dados.get('parcelas'))
    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 60) {
      erros.push('Parcelas: informe um número inteiro de 1 a 60.')
      parcelas = 1
    } else if (parcelas > 1 && valor === null) {
      erros.push('Informe o valor para parcelar.')
    } else if (valor !== null && Math.round(valor * 100) < parcelas) {
      erros.push('Cada parcela precisa ser de pelo menos R$ 0,01.')
    }
  }
  const observacao = valores.observacao.trim() || null
  const codigo = valores.codigo.trim() || null
  if (codigo !== null && codigo.length > 60) erros.push('Código: no máximo 60 caracteres.')
  const editandoId =
    valores.id !== '' && Number.isInteger(Number(valores.id)) ? Number(valores.id) : null
  const agendar = texto(dados.get('agendar')) !== ''

  if (erros.length) return { estado: { erros, valores }, gravar: null, novaPeca, editandoId, agendar }
  return {
    estado: { erros: [] },
    gravar: { pecaId, data, odometro, odometroEstimado, observacao, codigo, valor, parcelas },
    novaPeca,
    editandoId,
    agendar,
  }
}
