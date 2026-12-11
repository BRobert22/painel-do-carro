import { sql } from '../../../db/client'

export const dynamic = 'force-dynamic'

// Usada pelo healthcheck do container: só responde 200 se o app alcança o banco.
export async function GET() {
  try {
    await sql`select 1`
    return Response.json({ status: 'ok' })
  } catch {
    return Response.json({ status: 'erro' }, { status: 503 })
  }
}
