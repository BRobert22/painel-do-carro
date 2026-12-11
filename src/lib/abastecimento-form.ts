import { dataValida, lerNumero, texto } from './entrada'
import { validarAbastecimento } from '../domain/validacao'
import type { Abastecimento, NovoAbastecimento, TipoCombustivel } from '../domain/tipos'
import type { ResultadoAbastecimento } from './abastecimento-resultado'

export interface ValoresForm {
  id: string
  data: string
  odometro: string
  litros: string
  valorPago: string
  tipo: string
  tanqueCheio: boolean
  precoTabela: string
}

export interface EstadoForm {
  erros: string[]
  avisos: string[]
  ok?: boolean
  /** Presente ao criar um abastecimento: o que mostrar depois de salvar. */
  resultado?: ResultadoAbastecimento
  /** Valores digitados, devolvidos quando não gravou, para o formulário não perdê-los. */
  valores?: ValoresForm
}

export function ecoarValores(dados: FormData): ValoresForm {
  return {
    id: texto(dados.get('id')),
    data: texto(dados.get('data')),
    odometro: texto(dados.get('odometro')),
    litros: texto(dados.get('litros')),
    valorPago: texto(dados.get('valorPago')),
    tipo: texto(dados.get('tipo')),
    tanqueCheio: dados.get('tanqueCheio') === 'on',
    precoTabela: texto(dados.get('precoTabela')),
  }
}

// Limites das colunas numeric/integer do schema (evita estouro no Postgres).
const MAX_ODOMETRO = 2_000_000_000
const MAX_LITROS = 9999.999 // numeric(7,3)
const MAX_VALOR = 99_999_999.99 // numeric(10,2)
const MAX_PRECO = 999.999 // numeric(6,3)

const TIPOS: TipoCombustivel[] = ['gasolina_comum', 'gasolina_aditivada', 'etanol']

export interface Decisao {
  estado: EstadoForm
  gravar: NovoAbastecimento | null
  editandoId: number | null
}

export function decidirAbastecimento(
  dados: FormData,
  existentes: Abastecimento[],
  ctx: { capacidadeTanqueL: number | null; hoje: string },
): Decisao {
  const erros: string[] = []
  const valores = ecoarValores(dados)
  const data = texto(dados.get('data'))
  if (!dataValida(data)) erros.push('Informe uma data válida.')
  const odometro = lerNumero(dados.get('odometro'))
  if (!Number.isInteger(odometro) || odometro < 0 || odometro > MAX_ODOMETRO) {
    erros.push('Informe um odômetro válido (km inteiro).')
  }
  const litros = lerNumero(dados.get('litros'))
  if (!Number.isFinite(litros)) erros.push('Informe os litros.')
  else if (litros > MAX_LITROS) erros.push('Litros grande demais.')
  const valorPago = lerNumero(dados.get('valorPago'))
  if (!Number.isFinite(valorPago)) erros.push('Informe o valor pago.')
  else if (valorPago > MAX_VALOR) erros.push('Valor pago grande demais.')
  const tipo = String(dados.get('tipo') ?? '') as TipoCombustivel
  if (!TIPOS.includes(tipo)) erros.push('Escolha o tipo de combustível.')
  const precoRaw = dados.get('precoTabela')
  const precoTabela = typeof precoRaw === 'string' && precoRaw.trim() !== '' ? lerNumero(precoRaw) : null
  if (precoTabela !== null && !(precoTabela > 0 && precoTabela <= MAX_PRECO)) {
    erros.push('Preço de tabela inválido.')
  }
  const idRaw = dados.get('id')
  const editandoId = typeof idRaw === 'string' && idRaw !== '' ? Number(idRaw) : null

  if (erros.length) return { estado: { erros, avisos: [], valores }, gravar: null, editandoId }

  const novo: NovoAbastecimento = {
    data,
    odometro,
    litros,
    valorPago,
    tipo,
    tanqueCheio: dados.get('tanqueCheio') === 'on',
    precoTabela,
  }
  const r = validarAbastecimento(novo, existentes, {
    ...ctx,
    editandoId: editandoId ?? undefined,
  })
  if (r.erros.length) return { estado: { ...r, valores }, gravar: null, editandoId }
  if (r.avisos.length && dados.get('confirmado') !== 'on') {
    return { estado: { ...r, valores }, gravar: null, editandoId }
  }
  return { estado: { erros: [], avisos: [], ok: true }, gravar: novo, editandoId }
}
