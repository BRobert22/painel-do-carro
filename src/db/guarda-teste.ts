// Garante que testes de banco (que fazem TRUNCATE ... CASCADE) rodem só no banco de teste.
export function resolverUrlDeTeste(urlTeste: string | undefined): string {
  if (!urlTeste) {
    throw new Error('DATABASE_URL_TEST não definida: recusando rodar testes contra o banco de desenvolvimento')
  }
  let nome: string
  try {
    nome = new URL(urlTeste).pathname.replace(/^\//, '')
  } catch {
    throw new Error('DATABASE_URL_TEST inválida')
  }
  if (!nome.endsWith('_test')) {
    throw new Error(`DATABASE_URL_TEST aponta para "${nome}": o nome do banco deve terminar em _test`)
  }
  return urlTeste
}
