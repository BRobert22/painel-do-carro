import type { NovaDespesa } from '../db/repos/despesas'
import { dataValida, lerNumero, texto } from './entrada'

export interface ValoresDespesa {
  id: string
  data: string
  categoriaId: string
  descricao: string
  valor: string
  odometro: string
  fornecedor: string
  parcelas: string
}

export interface EstadoDespesa {
  erros: string[]
  ok?: boolean
  /** Valores digitados, devolvidos quando não gravou. */
  valores?: ValoresDespesa
}

export function ecoarDespesa(dados: FormData): ValoresDespesa {
  return {
    id: texto(dados.get('id')),
    data: texto(dados.get('data')),
    categoriaId: texto(dados.get('categoriaId')),
    descricao: texto(dados.get('descricao')),
    valor: texto(dados.get('valor')),
    odometro: texto(dados.get('odometro')),
    fornecedor: texto(dados.get('fornecedor')),
    parcelas: texto(dados.get('parcelas')),
  }
}

export interface DecisaoDespesa {
  estado: EstadoDespesa
  gravar: NovaDespesa | null
  editandoId: number | null
}

/** `categoriasValidas`: ids que podem receber lançamentos (ativas + a atual da despesa em edição). */
export function decidirDespesa(dados: FormData, categoriasValidas: number[]): DecisaoDespesa {
  const erros: string[] = []
  const valores = ecoarDespesa(dados)
  const data = texto(dados.get('data'))
  if (!dataValida(data)) erros.push('Informe uma data válida.')
  const categoriaId = Number(texto(dados.get('categoriaId')))
  if (!Number.isInteger(categoriaId) || !categoriasValidas.includes(categoriaId)) {
    erros.push('Escolha uma categoria.')
  }
  const descricao = texto(dados.get('descricao')).trim()
  if (descricao === '') erros.push('Informe a descrição.')
  const valor = lerNumero(dados.get('valor'))
  if (!(valor > 0) || !Number.isFinite(valor)) erros.push('O valor deve ser maior que zero.')
  else if (valor >= 100_000_000) erros.push('Valor grande demais.')
  const parcelasTxt = texto(dados.get('parcelas')).trim()
  let parcelas = 1
  if (parcelasTxt !== '') {
    parcelas = lerNumero(dados.get('parcelas'))
    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 60) {
      erros.push('Parcelas: informe um número inteiro de 1 a 60.')
      parcelas = 1
    }
  }
  if (valor > 0 && Math.round(valor * 100) < parcelas) {
    erros.push('Cada parcela precisa ser de pelo menos R$ 0,01.')
  }
  const odoTxt = texto(dados.get('odometro')).trim()
  let odometro: number | null = null
  if (odoTxt !== '') {
    odometro = lerNumero(dados.get('odometro'))
    if (!Number.isInteger(odometro) || odometro < 0 || odometro > 2_000_000_000) {
      erros.push('Odômetro inválido (km inteiro).')
    }
  }
  const fornecedor = texto(dados.get('fornecedor')).trim() || null
  const idTxt = texto(dados.get('id'))
  const editandoId = idTxt !== '' && Number.isInteger(Number(idTxt)) ? Number(idTxt) : null

  if (erros.length) return { estado: { erros, valores }, gravar: null, editandoId }
  return {
    estado: { erros: [], ok: true },
    gravar: { data, odometro, categoriaId, descricao, valor: Math.round(valor * 100) / 100, fornecedor, parcelas },
    editandoId,
  }
}
