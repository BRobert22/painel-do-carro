import {
  diasEntre,
  situacaoVencimento,
  type SituacaoVencimento,
  type Vencimento,
} from '../domain/vencimentos'
import { formatarData } from './formato'

const numero = (n: number) => n.toLocaleString('pt-BR')
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios)

export interface DetalheVencimento {
  situacao: SituacaoVencimento
  /** "a cada 10.000 km", "a cada 12 meses" ou a meta única. */
  regra: string
  /** "Faltam 1.688 km", "Em 20 dias", "Atrasado 812 km". */
  falta: string
  /** Quanto do intervalo já foi consumido (0 a 1); null quando não há intervalo conhecido. */
  progresso: number | null
}

const PESO = { vencido: 2, proximo: 1, ok: 0 } as const

function textoRegra(v: Vencimento): string {
  if (v.recorrente) {
    const partes: string[] = []
    if (v.intervaloMeses !== null) partes.push(`${v.intervaloMeses} ${plural(v.intervaloMeses, 'mês', 'meses')}`)
    if (v.intervaloKm !== null) partes.push(`${numero(v.intervaloKm)} km`)
    if (partes.length > 0) return `a cada ${partes.join(' ou ')}`
  }
  const alvos: string[] = []
  if (v.dataAlvo !== null) alvos.push(`até ${formatarData(v.dataAlvo)}`)
  if (v.odometroAlvo !== null) alvos.push(`aos ${numero(v.odometroAlvo)} km`)
  return alvos.join(' ou ')
}

/**
 * Texto e progresso de um vencimento. Com data e km, vale o pior dos dois: o que já passou,
 * senão o que está em breve, senão o que consumiu mais do intervalo.
 */
export function detalharVencimento(
  v: Vencimento,
  hoje: string,
  odometroAtual: number,
): DetalheVencimento {
  const situacao = situacaoVencimento(v, hoje, odometroAtual)

  type Eixo = { sit: SituacaoVencimento; falta: string; progresso: number | null }
  const eixos: Eixo[] = []

  if (v.dataAlvo !== null) {
    const dias = diasEntre(hoje, v.dataAlvo)
    const sit: SituacaoVencimento = dias < 0 ? 'vencido' : dias <= 30 ? 'proximo' : 'ok'
    const falta =
      dias < 0
        ? `Atrasado ${-dias} ${plural(-dias, 'dia', 'dias')}`
        : dias === 0
          ? 'Vence hoje'
          : `Em ${dias} ${plural(dias, 'dia', 'dias')}`
    const total = v.intervaloMeses !== null ? v.intervaloMeses * 30.4375 : null
    eixos.push({
      sit,
      falta,
      progresso: total !== null && total > 0 ? Math.min(1, Math.max(0, 1 - dias / total)) : null,
    })
  }
  if (v.odometroAlvo !== null) {
    const faltam = v.odometroAlvo - odometroAtual
    const sit: SituacaoVencimento = faltam <= 0 ? 'vencido' : faltam <= 2000 ? 'proximo' : 'ok'
    const falta =
      faltam <= 0 ? `Atrasado ${numero(-faltam)} km` : `Faltam ${numero(faltam)} km`
    const total = v.intervaloKm
    eixos.push({
      sit,
      falta,
      progresso: total !== null && total > 0 ? Math.min(1, Math.max(0, 1 - faltam / total)) : null,
    })
  }

  // Estável: em empate, o primeiro (data) ou o de maior progresso.
  const pior = [...eixos].sort(
    (a, b) => PESO[b.sit] - PESO[a.sit] || (b.progresso ?? 0) - (a.progresso ?? 0),
  )[0]

  return {
    situacao,
    regra: textoRegra(v),
    falta: pior?.falta ?? '',
    progresso: pior?.progresso ?? null,
  }
}

export const ROTULO_SITUACAO: Record<SituacaoVencimento, string> = {
  ok: 'Em dia',
  proximo: 'Vence em breve',
  vencido: 'Atrasado',
}
