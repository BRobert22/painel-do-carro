import { lerNumero, texto } from './entrada'

export interface ValoresPeca {
  id: string
  nome: string
  vidaUtilKm: string
  vidaUtilMeses: string
}

export interface EstadoPeca {
  erros: string[]
  ok?: boolean
  valores?: ValoresPeca
}

export interface PecaParaGravar {
  id: number | null
  nome: string
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
}

function inteiroOpcional(dados: FormData, campo: string, rotulo: string, erros: string[]): number | null {
  if (texto(dados.get(campo)).trim() === '') return null
  const n = lerNumero(dados.get(campo))
  if (!Number.isInteger(n) || n <= 0 || n > 10_000_000) {
    erros.push(`${rotulo}: informe um número inteiro maior que zero.`)
    return null
  }
  return n
}

export function decidirPeca(dados: FormData): { estado: EstadoPeca; gravar: PecaParaGravar | null } {
  const valores: ValoresPeca = {
    id: texto(dados.get('id')),
    nome: texto(dados.get('nome')),
    vidaUtilKm: texto(dados.get('vidaUtilKm')),
    vidaUtilMeses: texto(dados.get('vidaUtilMeses')),
  }
  const erros: string[] = []
  const nome = valores.nome.trim()
  if (nome === '') erros.push('Informe o nome da peça.')
  const vidaUtilKm = inteiroOpcional(dados, 'vidaUtilKm', 'Vida útil em km', erros)
  const vidaUtilMeses = inteiroOpcional(dados, 'vidaUtilMeses', 'Vida útil em meses', erros)
  const id = valores.id !== '' && Number.isInteger(Number(valores.id)) ? Number(valores.id) : null
  if (erros.length) return { estado: { erros, valores }, gravar: null }
  return { estado: { erros: [], ok: true }, gravar: { id, nome, vidaUtilKm, vidaUtilMeses } }
}
