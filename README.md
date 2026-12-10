# Painel do Carro

App pessoal (PWA) para controlar os gastos do carro: abastecimentos com análise de consumo, outras despesas (manutenção, IPVA, seguro, multas...) e vencimentos. Nasceu de uma planilha de controle de combustível e virou um app instalável no celular, hospedado numa VPS própria e acessado só pela rede Tailscale.

## O que faz

- **Abastecimentos:** data, odômetro, litros, tipo de combustível (gasolina comum, aditivada ou etanol), valor pago, preço de tabela e tanque cheio/parcial. Validação de odômetro, litros e valor, com avisos que pedem confirmação (litros acima da capacidade do tanque, data futura, preço fora do padrão).
- **Consumo (km/L):** calculado sempre sob demanda, só entre dois tanques cheios consecutivos, somando os litros dos parciais. Cada intervalo é classificado como *puro* (um só combustível) ou *misto*. Nada derivado é gravado no banco ([ADR 0002](docs/adr/0002-consumo-sempre-calculado.md)).
- **Despesas:** lançamentos por categoria editável, com fornecedor e odômetro opcionais.
- **Vencimentos:** por data e/ou km, únicos ou recorrentes. Ao marcar como pago, cria a despesa e gera o próximo vencimento numa única transação.
- **Análises:** custo por km (combustível), custo total de uso, consumo por mês e por tipo, preço médio por litro e tabela mensal, por período (12 meses, ano ou tudo).
- **Exportação:** CSV de abastecimentos e de despesas, pronto para o Excel em português.
- **Importação:** script avulso que carrega a planilha antiga, conferindo contagem e somas.

Tudo em português do Brasil: R$ com vírgula, datas dd/mm/aaaa, horário de Brasília.

## Stack

Next.js (App Router, Server Components e Server Actions), TypeScript, Postgres 17 com Drizzle ORM, Vitest, Recharts. Empacotado com Docker; backup com `pg_dump`.

A regra de negócio fica em funções puras em `src/domain/`, testadas sem banco. Os repositórios em `src/db/repos/` são finos.

## Rodando localmente

Requisitos: Node 22 e Docker.

```bash
cp .env.example .env
docker compose up -d db          # Postgres 17 com os bancos gasolina e gasolina_test
npm ci
npm run db:migrate
npm run db:seed                  # cria o veículo e as categorias padrão
npm run dev                      # http://localhost:3000
```

Se algo já usa a porta 5432 na sua máquina, publique o Postgres em outra porta (por exemplo com um `docker-compose.override.yml`) e ajuste as duas URLs no `.env`.

Testes (os de banco usam só o banco `*_test`; o guarda recusa qualquer outro):

```bash
npx tsc --noEmit
npx vitest run
```

## Decisões de projeto

- **Sem login, acesso por Tailscale:** é um app de uma pessoa só. A segurança é de rede, não de aplicação ([ADR 0001](docs/adr/0001-sem-login-acesso-via-tailscale.md)). **Não exponha este app na internet pública.**
- **Datas como texto `AAAA-MM-DD`**, nunca como objeto `Date`, para não deslocar o dia por fuso.
- **Glossário** do domínio em [GLOSSARY.md](GLOSSARY.md); desenho e plano de implementação em [docs/superpowers](docs/superpowers).

## Publicação

Docker de produção, backup, restauração e importação da planilha: [deploy/README.md](deploy/README.md). Deploy automático a cada push no `master`, via GitHub Actions e Tailscale: [deploy/DEPLOY-AUTOMATICO.md](deploy/DEPLOY-AUTOMATICO.md).

## Licença

[MIT](LICENSE).
