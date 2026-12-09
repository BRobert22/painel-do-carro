import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { db, sql } from './client'

export async function aplicarMigracoes(): Promise<void> {
  await migrate(db, { migrationsFolder: './drizzle' })
}

if (process.argv[1] && /migrate\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) {
  aplicarMigracoes()
    .then(() => sql.end())
    .then(() => console.log('Migrações aplicadas'))
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
}
