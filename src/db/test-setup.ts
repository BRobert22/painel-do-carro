import 'dotenv/config'
import { resolverUrlDeTeste } from './guarda-teste'

// Testes de banco usam sempre o banco de teste (falha se ausente ou sem sufixo _test).
process.env.DATABASE_URL = resolverUrlDeTeste(process.env.DATABASE_URL_TEST)
