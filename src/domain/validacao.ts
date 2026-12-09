import type { Abastecimento, NovoAbastecimento } from './tipos'

export interface ContextoValidacao {
  capacidadeTanqueL: number | null
  hoje: string
  editandoId?: number
}

export interface ResultadoValidacao {
  erros: string[]
  avisos: string[]
}

const LIMITE_VARIACAO_PRECO = 0.3
const MIN_LANCAMENTOS_PRECO = 3
const MAX_LANCAMENTOS_PRECO = 10

export function validarAbastecimento(
  novo: NovoAbastecimento,
  existentes: Abastecimento[],
  ctx: ContextoValidacao,
): ResultadoValidacao {
  const erros: string[] = []
  const avisos: string[] = []
  const outros = existentes.filter((e) => e.id !== ctx.editandoId)

  if (!(novo.litros > 0)) erros.push('Os litros devem ser maiores que zero.')
  if (!(novo.valorPago > 0)) erros.push('O valor pago deve ser maior que zero.')

  if (outros.some((e) => e.data === novo.data && e.odometro === novo.odometro)) {
    erros.push('Já existe um abastecimento com a mesma data e o mesmo odômetro.')
  }

  const anteriorConflitante = outros.some(
    (e) => e.data < novo.data && e.odometro >= novo.odometro,
  )
  if (anteriorConflitante) {
    erros.push(
      'O odômetro deve ser maior que o de todos os lançamentos de data anterior.',
    )
  }
  const posteriorConflitante = outros.some(
    (e) => e.data > novo.data && e.odometro <= novo.odometro,
  )
  if (posteriorConflitante) {
    erros.push(
      'O odômetro deve ser menor que o de todos os lançamentos de data posterior.',
    )
  }

  if (ctx.capacidadeTanqueL !== null && novo.litros > ctx.capacidadeTanqueL) {
    avisos.push(
      `Os litros (${novo.litros}) excedem a capacidade do tanque (${ctx.capacidadeTanqueL} L).`,
    )
  }

  if (novo.data > ctx.hoje) avisos.push('A data do abastecimento está no futuro.')

  if (novo.litros > 0) {
    const mesmoTipo = outros
      .filter((e) => e.tipo === novo.tipo && e.litros > 0)
      .sort((a, b) => (a.data === b.data ? a.id - b.id : a.data < b.data ? -1 : 1))
      .slice(-MAX_LANCAMENTOS_PRECO)
    if (mesmoTipo.length >= MIN_LANCAMENTOS_PRECO) {
      const media =
        mesmoTipo.reduce((s, e) => s + e.valorPago / e.litros, 0) / mesmoTipo.length
      const preco = novo.valorPago / novo.litros
      if (media > 0 && Math.abs(preco - media) / media > LIMITE_VARIACAO_PRECO) {
        avisos.push(
          `O preço por litro (R$ ${preco.toFixed(2)}) difere mais de 30% da média recente (R$ ${media.toFixed(2)}).`,
        )
      }
    }
  }

  return { erros, avisos }
}
