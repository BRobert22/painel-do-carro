import { db, sql } from './client'
import { categoria, peca, veiculo } from './schema'

export const CATEGORIAS_PADRAO = [
  'Manutenção',
  'IPVA',
  'Licenciamento',
  'Seguro',
  'Multas',
  'Estacionamento e pedágio',
  'Lavagem',
  'Outros',
]

export const PECAS_PADRAO = ['Óleo e filtro', 'Pneus', 'Pastilhas de freio', 'Bateria', 'Correia dentada']

export async function semear(): Promise<void> {
  const existentes = await db.select({ id: veiculo.id }).from(veiculo).limit(1)
  if (existentes.length === 0) {
    await db.insert(veiculo).values({ nome: 'Meu carro' })
  }
  // Só semeia a lista padrão quando ainda não há categorias: depois disso a lista é do dono
  // (renomear/desativar precisa sobreviver a reinícios do contêiner).
  const jaTem = await db.select({ id: categoria.id }).from(categoria).limit(1)
  if (jaTem.length === 0) {
    await db.insert(categoria).values(CATEGORIAS_PADRAO.map((nome) => ({ nome })))
  }
  const jaTemPecas = await db.select({ id: peca.id }).from(peca).limit(1)
  if (jaTemPecas.length === 0) {
    await db.insert(peca).values(PECAS_PADRAO.map((nome) => ({ nome })))
  }
}

if (process.argv[1] && /seed\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) {
  semear()
    .then(() => sql.end())
    .then(() => console.log('Seed concluído'))
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
}
