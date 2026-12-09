import { validarAbastecimento } from '../domain/validacao'
import type { Abastecimento, NovoAbastecimento, TipoCombustivel } from '../domain/tipos'

export interface EstadoForm {
  erros: string[]
  avisos: string[]
  ok?: boolean
}

const TIPOS: TipoCombustivel[] = ['gasolina_comum', 'gasolina_aditivada', 'etanol']

function num(v: FormDataEntryValue | null): number {
  if (typeof v !== 'string' || v.trim() === '') return NaN
  return Number(v.trim().replace(',', '.'))
}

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
  const data = String(dados.get('data') ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) erros.push('Informe uma data válida.')
  const odometro = num(dados.get('odometro'))
  if (!Number.isInteger(odometro) || odometro < 0) erros.push('Informe um odômetro válido (km inteiro).')
  const litros = num(dados.get('litros'))
  if (!Number.isFinite(litros)) erros.push('Informe os litros.')
  const valorPago = num(dados.get('valorPago'))
  if (!Number.isFinite(valorPago)) erros.push('Informe o valor pago.')
  const tipo = String(dados.get('tipo') ?? '') as TipoCombustivel
  if (!TIPOS.includes(tipo)) erros.push('Escolha o tipo de combustível.')
  const precoRaw = dados.get('precoTabela')
  const precoTabela = typeof precoRaw === 'string' && precoRaw.trim() !== '' ? num(precoRaw) : null
  if (precoTabela !== null && !(precoTabela > 0)) erros.push('Preço de tabela inválido.')
  const idRaw = dados.get('id')
  const editandoId = typeof idRaw === 'string' && idRaw !== '' ? Number(idRaw) : null

  if (erros.length) return { estado: { erros, avisos: [] }, gravar: null, editandoId }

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
  if (r.erros.length) return { estado: r, gravar: null, editandoId }
  if (r.avisos.length && dados.get('confirmado') !== 'on') {
    return { estado: r, gravar: null, editandoId }
  }
  return { estado: { erros: [], avisos: [], ok: true }, gravar: novo, editandoId }
}
