import type { NovaTroca } from '../db/repos/trocas'
import { dataValida, lerNumero, texto } from './entrada'

export interface ValoresTroca {
  id: string
  pecaId: string
  data: string
  odometro: string
  valor: string
  observacao: string
}

export interface EstadoTroca {
  erros: string[]
  /** Valores digitados, devolvidos quando não gravou. */
  valores?: ValoresTroca
}

export interface DecisaoTroca {
  estado: EstadoTroca
  gravar: NovaTroca | null
  editandoId: number | null
  agendar: boolean
}

export function ecoarTroca(dados: FormData): ValoresTroca {
  return {
    id: texto(dados.get('id')),
    pecaId: texto(dados.get('pecaId')),
    data: texto(dados.get('data')),
    odometro: texto(dados.get('odometro')),
    valor: texto(dados.get('valor')),
    observacao: texto(dados.get('observacao')),
  }
}

/** `pecasValidas`: ids que podem receber trocas (ativas + a atual da troca em edição). */
export function decidirTroca(dados: FormData, pecasValidas: number[]): DecisaoTroca {
  const erros: string[] = []
  const valores = ecoarTroca(dados)
  const pecaId = Number(valores.pecaId)
  if (!Number.isInteger(pecaId) || !pecasValidas.includes(pecaId)) erros.push('Escolha uma peça.')
  const data = valores.data
  if (!dataValida(data)) erros.push('Informe uma data válida.')
  const odometro = lerNumero(dados.get('odometro'))
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > 2_000_000_000) {
    erros.push('Informe o km da troca (número inteiro).')
  }
  let valor: number | null = null
  if (valores.valor.trim() !== '') {
    const v = lerNumero(dados.get('valor'))
    if (!(v > 0) || !Number.isFinite(v)) erros.push('O valor deve ser maior que zero.')
    else if (v >= 100_000_000) erros.push('Valor grande demais.')
    else valor = Math.round(v * 100) / 100
  }
  const observacao = valores.observacao.trim() || null
  const editandoId =
    valores.id !== '' && Number.isInteger(Number(valores.id)) ? Number(valores.id) : null
  const agendar = texto(dados.get('agendar')) !== ''

  if (erros.length) return { estado: { erros, valores }, gravar: null, editandoId, agendar }
  return {
    estado: { erros: [] },
    gravar: { pecaId, data, odometro, observacao, valor },
    editandoId,
    agendar,
  }
}
