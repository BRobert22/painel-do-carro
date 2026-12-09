import 'dotenv/config'

// Testes de banco usam sempre o banco de teste.
if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST
}
