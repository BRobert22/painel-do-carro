export const GRUPOS_PECAS = [
  'Motor',
  'Arrefecimento',
  'Freios',
  'Suspensão e direção',
  'Transmissão',
  'Pneus e rodas',
  'Elétrica',
  'Ar-condicionado',
  'Filtros e escapamento',
  'Outros',
] as const
export type GrupoPeca = (typeof GRUPOS_PECAS)[number]

export interface ItemCatalogo {
  nome: string
  grupo: GrupoPeca
  /** Vida útil típica, só uma sugestão: depende do carro e de como ele é usado. */
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
}

const i = (grupo: GrupoPeca, nome: string, vidaUtilKm: number | null, vidaUtilMeses: number | null): ItemCatalogo => ({
  nome,
  grupo,
  vidaUtilKm,
  vidaUtilMeses,
})

export const CATALOGO_PECAS: ItemCatalogo[] = [
  i('Motor', 'Óleo do motor', 10_000, 12),
  i('Motor', 'Filtro de óleo', 10_000, 12),
  i('Motor', 'Velas de ignição', 40_000, 48),
  i('Motor', 'Cabos de vela', 60_000, 60),
  i('Motor', 'Correia dentada', 60_000, 60),
  i('Motor', 'Tensor da correia dentada', 60_000, 60),
  i('Motor', 'Correia do alternador', 50_000, 48),
  i('Motor', 'Bomba d’água', 60_000, 60),
  i('Motor', 'Junta do cabeçote', null, null),
  i('Motor', 'Coxim do motor', 80_000, null),
  i('Arrefecimento', 'Fluido de arrefecimento', 40_000, 24),
  i('Arrefecimento', 'Válvula termostática', 60_000, null),
  i('Arrefecimento', 'Radiador', null, null),
  i('Arrefecimento', 'Mangueiras do radiador', 60_000, null),
  i('Freios', 'Pastilhas de freio', 30_000, null),
  i('Freios', 'Discos de freio', 60_000, null),
  i('Freios', 'Lonas de freio', 60_000, null),
  i('Freios', 'Fluido de freio', 40_000, 24),
  i('Freios', 'Cabo do freio de mão', null, null),
  i('Suspensão e direção', 'Amortecedores', 60_000, null),
  i('Suspensão e direção', 'Molas', null, null),
  i('Suspensão e direção', 'Pivôs', 80_000, null),
  i('Suspensão e direção', 'Terminais de direção', 80_000, null),
  i('Suspensão e direção', 'Buchas da suspensão', 60_000, null),
  i('Suspensão e direção', 'Bieletas', 60_000, null),
  i('Suspensão e direção', 'Rolamento de roda', 80_000, null),
  i('Suspensão e direção', 'Fluido da direção', 60_000, 36),
  i('Transmissão', 'Óleo do câmbio', 60_000, 48),
  i('Transmissão', 'Kit de embreagem', 80_000, null),
  i('Transmissão', 'Fluido da embreagem', 40_000, 24),
  i('Transmissão', 'Homocinéticas', 80_000, null),
  i('Pneus e rodas', 'Pneus', 40_000, 60),
  i('Pneus e rodas', 'Alinhamento e balanceamento', 10_000, 12),
  i('Pneus e rodas', 'Estepe', null, 60),
  i('Elétrica', 'Bateria', null, 36),
  i('Elétrica', 'Alternador', null, null),
  i('Elétrica', 'Motor de arranque', null, null),
  i('Elétrica', 'Lâmpadas dos faróis', null, null),
  i('Elétrica', 'Palhetas do limpador', null, 12),
  i('Ar-condicionado', 'Filtro de cabine', 15_000, 12),
  i('Ar-condicionado', 'Gás do ar-condicionado', null, 24),
  i('Ar-condicionado', 'Compressor do ar-condicionado', null, null),
  i('Filtros e escapamento', 'Filtro de ar', 15_000, 12),
  i('Filtros e escapamento', 'Filtro de combustível', 20_000, 24),
  i('Filtros e escapamento', 'Sonda lambda', 80_000, null),
  i('Filtros e escapamento', 'Catalisador', null, null),
  i('Filtros e escapamento', 'Silencioso', null, null),
]

export interface PecaDoBanco {
  id: number
  nome: string
  grupo: string | null
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
}

/** Uma opção do seletor: peça já cadastrada (com id) ou item do catálogo ainda não usado (id null). */
export interface OpcaoCatalogo {
  id: number | null
  nome: string
  grupo: string
  vidaUtilKm: number | null
  vidaUtilMeses: number | null
}

export const normalizarNome = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')

/** Peças do banco primeiro; o catálogo entra só com o que ainda não foi cadastrado. */
export function opcoesDePeca(doBanco: PecaDoBanco[]): OpcaoCatalogo[] {
  const noCatalogo = new Map(CATALOGO_PECAS.map((c) => [normalizarNome(c.nome), c]))
  const usados = new Set<string>()
  const opcoes: OpcaoCatalogo[] = doBanco.map((p) => {
    const chave = normalizarNome(p.nome)
    usados.add(chave)
    return {
      id: p.id,
      nome: p.nome,
      grupo: p.grupo ?? noCatalogo.get(chave)?.grupo ?? 'Outros',
      vidaUtilKm: p.vidaUtilKm,
      vidaUtilMeses: p.vidaUtilMeses,
    }
  })
  for (const c of CATALOGO_PECAS) {
    if (!usados.has(normalizarNome(c.nome))) {
      opcoes.push({ id: null, nome: c.nome, grupo: c.grupo, vidaUtilKm: c.vidaUtilKm, vidaUtilMeses: c.vidaUtilMeses })
    }
  }
  return opcoes
}

export function buscarOpcoesPeca(opcoes: OpcaoCatalogo[], termo: string): OpcaoCatalogo[] {
  const t = normalizarNome(termo)
  if (t === '') return opcoes
  return opcoes.filter((o) => normalizarNome(o.nome).includes(t) || normalizarNome(o.grupo).includes(t))
}
