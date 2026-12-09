import type { Veiculo } from '../db/repos/veiculo'
import { lerNumero, texto } from './entrada'

export interface ValoresVeiculo {
  nome: string
  placa: string
  ano: string
  odometroInicial: string
  capacidadeTanqueL: string
}

export interface EstadoVeiculo {
  erros: string[]
  ok?: boolean
  valores?: ValoresVeiculo
}

export function decidirVeiculo(
  dados: FormData,
  anoMaximo: number,
): { estado: EstadoVeiculo; gravar: Omit<Veiculo, 'id'> | null } {
  const valores: ValoresVeiculo = {
    nome: texto(dados.get('nome')),
    placa: texto(dados.get('placa')),
    ano: texto(dados.get('ano')),
    odometroInicial: texto(dados.get('odometroInicial')),
    capacidadeTanqueL: texto(dados.get('capacidadeTanqueL')),
  }
  const erros: string[] = []
  const nome = valores.nome.trim()
  if (nome === '') erros.push('Informe o nome do veículo.')
  const placa = valores.placa.trim().toUpperCase() || null
  let ano: number | null = null
  if (valores.ano.trim() !== '') {
    ano = lerNumero(dados.get('ano'))
    if (!Number.isInteger(ano) || ano < 1900 || ano > anoMaximo) erros.push('Ano inválido.')
  }
  let odometroInicial: number | null = null
  if (valores.odometroInicial.trim() !== '') {
    odometroInicial = lerNumero(dados.get('odometroInicial'))
    if (!Number.isInteger(odometroInicial) || odometroInicial < 0 || odometroInicial > 2_000_000_000) {
      erros.push('Odômetro inicial inválido (km inteiro).')
    }
  }
  let capacidadeTanqueL: number | null = null
  if (valores.capacidadeTanqueL.trim() !== '') {
    const c = lerNumero(dados.get('capacidadeTanqueL'))
    if (!(c > 0) || c > 9999.9) erros.push('A capacidade do tanque deve ser maior que zero.')
    else capacidadeTanqueL = Math.round(c * 10) / 10
  }
  if (erros.length) return { estado: { erros, valores }, gravar: null }
  return {
    estado: { erros: [], ok: true },
    gravar: { nome, placa, ano, odometroInicial, capacidadeTanqueL },
  }
}

export interface EstadoCategoria {
  erros: string[]
  ok?: boolean
  nome?: string
}

export function decidirCategoria(dados: FormData): {
  estado: EstadoCategoria
  nome: string | null
  id: number | null
} {
  const bruto = texto(dados.get('nome'))
  const nome = bruto.trim()
  const idTxt = texto(dados.get('id'))
  const id = idTxt !== '' && Number.isInteger(Number(idTxt)) ? Number(idTxt) : null
  if (nome === '') return { estado: { erros: ['Informe o nome da categoria.'], nome: bruto }, nome: null, id }
  if (nome.length > 60) return { estado: { erros: ['Nome longo demais (máximo 60).'], nome: bruto }, nome: null, id }
  return { estado: { erros: [], ok: true }, nome, id }
}
