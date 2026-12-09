import { db, sql } from './client'
import { categoria, veiculo } from './schema'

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

export async function semear(): Promise<void> {
  const existentes = await db.select({ id: veiculo.id }).from(veiculo).limit(1)
  if (existentes.length === 0) {
    await db.insert(veiculo).values({ nome: 'Meu carro' })
  }
  await db
    .insert(categoria)
    .values(CATEGORIAS_PADRAO.map((nome) => ({ nome })))
    .onConflictDoNothing({ target: categoria.nome })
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
