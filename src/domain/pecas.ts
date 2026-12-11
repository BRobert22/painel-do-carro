import { diasEntre } from './vencimentos'

export interface PecaBase {
  id: number
  nome: string
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
}

export interface TrocaBase {
  id: number
  pecaId: number
  data: string
  odometro: number
  /** true quando o km foi estimado pelos abastecimentos, não digitado. */
  odometroEstimado?: boolean
  valor: number | null
  observacao: string | null
  /** Código da peça (ex.: o da Toyota). */
  codigo?: string | null
}

/** O que uma troca durou, até a troca seguinte da mesma peça. */
export interface Duracao {
  troca: TrocaBase
  /** null quando o km da troca seguinte não é maior (dado inconsistente). */
  km: number | null
  meses: number
  custoPorKm: number | null
}

/** A peça que está no carro agora: a da última troca. */
export interface EmUso {
  troca: TrocaBase
  kmRodados: number | null
  meses: number
  percentualKm: number | null
  percentualMeses: number | null
}

export interface ResumoPeca {
  peca: PecaBase
  duracoes: Duracao[]
  emUso: EmUso | null
  duracaoMediaKm: number | null
}

const DIAS_POR_MES = 30.4375
const umaCasa = (n: number) => Math.round(n * 10) / 10
const meses = (de: string, ate: string) => umaCasa(Math.max(0, diasEntre(de, ate)) / DIAS_POR_MES)

export function resumirPeca(
  peca: PecaBase,
  trocas: TrocaBase[],
  hoje: string,
  odometroAtual: number | null,
): ResumoPeca {
  const ordenadas = [...trocas].sort((a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro)

  const duracoes: Duracao[] = ordenadas.slice(0, -1).map((t, i) => {
    const seguinte = ordenadas[i + 1]
    const km = seguinte.odometro > t.odometro ? seguinte.odometro - t.odometro : null
    return {
      troca: t,
      km,
      meses: meses(t.data, seguinte.data),
      custoPorKm: t.valor !== null && km !== null ? t.valor / km : null,
    }
  })

  const ultima = ordenadas[ordenadas.length - 1]
  let emUso: EmUso | null = null
  if (ultima) {
    const kmRodados = odometroAtual === null ? null : odometroAtual - ultima.odometro
    const mesesEmUso = meses(ultima.data, hoje)
    emUso = {
      troca: ultima,
      kmRodados,
      meses: mesesEmUso,
      percentualKm:
        kmRodados !== null && peca.vidaUtilKm ? Math.round((kmRodados / peca.vidaUtilKm) * 100) : null,
      percentualMeses: peca.vidaUtilMeses ? Math.round((mesesEmUso / peca.vidaUtilMeses) * 100) : null,
    }
  }

  const validos = duracoes.flatMap((d) => (d.km === null ? [] : [d.km]))
  return {
    peca,
    duracoes,
    emUso,
    duracaoMediaKm: validos.length > 0 ? validos.reduce((t, k) => t + k, 0) / validos.length : null,
  }
}
