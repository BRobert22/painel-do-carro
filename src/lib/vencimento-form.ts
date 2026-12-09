import type { Vencimento } from '../domain/vencimentos'
import { dataValida, lerNumero, texto } from './entrada'

export interface ValoresVencimento {
  descricao: string
  categoriaId: string
  dataAlvo: string
  odometroAlvo: string
  recorrente: boolean
  intervaloMeses: string
  intervaloKm: string
  valorEstimado: string
}

export interface EstadoVencimento {
  erros: string[]
  ok?: boolean
  valores?: ValoresVencimento
}

export function ecoarVencimento(dados: FormData): ValoresVencimento {
  return {
    descricao: texto(dados.get('descricao')),
    categoriaId: texto(dados.get('categoriaId')),
    dataAlvo: texto(dados.get('dataAlvo')),
    odometroAlvo: texto(dados.get('odometroAlvo')),
    recorrente: dados.get('recorrente') !== null,
    intervaloMeses: texto(dados.get('intervaloMeses')),
    intervaloKm: texto(dados.get('intervaloKm')),
    valorEstimado: texto(dados.get('valorEstimado')),
  }
}

export interface DecisaoVencimento {
  estado: EstadoVencimento
  gravar: Omit<Vencimento, 'id' | 'pago'> | null
}

/** Inteiro positivo opcional: vazio vira null; inválido gera erro. */
function inteiroOpcional(dados: FormData, campo: string, rotulo: string, erros: string[]): number | null {
  if (texto(dados.get(campo)).trim() === '') return null
  const n = lerNumero(dados.get(campo))
  if (!Number.isInteger(n) || n <= 0 || n > 2_000_000_000) {
    erros.push(`${rotulo} inválido (número inteiro maior que zero).`)
    return null
  }
  return n
}

/** `categorias`: categorias ativas (id e nome). */
export function decidirVencimento(
  dados: FormData,
  categorias: { id: number; nome: string }[],
): DecisaoVencimento {
  const erros: string[] = []
  const valores = ecoarVencimento(dados)

  const descricao = texto(dados.get('descricao')).trim()
  if (descricao === '') erros.push('Informe a descrição.')

  const cat = categorias.find((c) => String(c.id) === texto(dados.get('categoriaId')))
  if (!cat) erros.push('Escolha uma categoria.')

  const dataTxt = texto(dados.get('dataAlvo')).trim()
  let dataAlvo: string | null = null
  if (dataTxt !== '') {
    if (dataValida(dataTxt)) dataAlvo = dataTxt
    else erros.push('Informe uma data alvo válida.')
  }
  const odometroAlvo = inteiroOpcional(dados, 'odometroAlvo', 'Km alvo', erros)
  if (dataTxt === '' && texto(dados.get('odometroAlvo')).trim() === '') {
    erros.push('Informe a data alvo e/ou o km alvo.')
  }

  const recorrente = valores.recorrente
  let intervaloMeses = inteiroOpcional(dados, 'intervaloMeses', 'Intervalo em meses', erros)
  let intervaloKm = inteiroOpcional(dados, 'intervaloKm', 'Intervalo em km', erros)
  if (recorrente) {
    if (texto(dados.get('intervaloMeses')).trim() === '' && texto(dados.get('intervaloKm')).trim() === '') {
      erros.push('Vencimento recorrente precisa de intervalo em meses e/ou km.')
    }
  } else {
    intervaloMeses = null
    intervaloKm = null
  }

  let valorEstimado: number | null = null
  if (texto(dados.get('valorEstimado')).trim() !== '') {
    const n = lerNumero(dados.get('valorEstimado'))
    if (!Number.isFinite(n) || n < 0 || n >= 100_000_000) erros.push('Valor estimado inválido.')
    else valorEstimado = Math.round(n * 100) / 100
  }

  if (erros.length || !cat) return { estado: { erros, valores }, gravar: null }
  return {
    estado: { erros: [], ok: true },
    gravar: {
      descricao,
      categoria: cat.nome,
      dataAlvo,
      odometroAlvo,
      recorrente,
      intervaloMeses,
      intervaloKm,
      valorEstimado,
    },
  }
}

export interface ValoresPagamento {
  data: string
  odometro: string
  valor: string
}

export interface EstadoPagamento {
  erros: string[]
  ok?: boolean
  valores?: ValoresPagamento
}

export interface DecisaoPagamento {
  estado: EstadoPagamento
  vencimentoId: number | null
  gravar: { data: string; odometro: number; valor: number } | null
}

export function decidirPagamento(dados: FormData): DecisaoPagamento {
  const erros: string[] = []
  const valores: ValoresPagamento = {
    data: texto(dados.get('data')),
    odometro: texto(dados.get('odometro')),
    valor: texto(dados.get('valor')),
  }
  const idN = Number(texto(dados.get('id')))
  const vencimentoId = Number.isInteger(idN) && idN > 0 ? idN : null
  if (vencimentoId === null) erros.push('Vencimento inválido.')
  if (!dataValida(valores.data)) erros.push('Informe uma data válida.')
  const odometro = lerNumero(dados.get('odometro'))
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > 2_000_000_000) {
    erros.push('Odômetro inválido (km inteiro).')
  }
  const valor = lerNumero(dados.get('valor'))
  if (!(valor > 0) || !Number.isFinite(valor)) erros.push('O valor deve ser maior que zero.')
  else if (valor >= 100_000_000) erros.push('Valor grande demais.')

  if (erros.length) return { estado: { erros, valores }, vencimentoId, gravar: null }
  return {
    estado: { erros: [], ok: true },
    vencimentoId,
    gravar: { data: valores.data, odometro, valor: Math.round(valor * 100) / 100 },
  }
}

const ORDEM = { vencido: 0, proximo: 1, ok: 2 } as const

/** Mais urgente primeiro; dentro da mesma situação, por data alvo (sem data por último). */
export function ordenarPorUrgencia<T extends { situacao: keyof typeof ORDEM; dataAlvo: string | null }>(
  itens: T[],
): T[] {
  return [...itens].sort((a, b) => {
    if (ORDEM[a.situacao] !== ORDEM[b.situacao]) return ORDEM[a.situacao] - ORDEM[b.situacao]
    if (a.dataAlvo === b.dataAlvo) return 0
    if (a.dataAlvo === null) return 1
    if (b.dataAlvo === null) return -1
    return a.dataAlvo < b.dataAlvo ? -1 : 1
  })
}
