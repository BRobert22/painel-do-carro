# Controle de Veículo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App pessoal (PWA) que substitui a planilha `gasolina.xlsx`: abastecimentos com análise de consumo, outras despesas e próximos vencimentos.

**Architecture:** Next.js App Router com Server Components e Server Actions num único projeto. Toda a regra de negócio (consumo, indicadores, validação, vencimentos) fica em funções puras em `src/domain/`, testadas com Vitest sem banco. Postgres via Drizzle guarda só dados digitados (ADR 0002); repositórios finos em `src/db/repos/`.

**Tech Stack:** Next.js (App Router) + React + TypeScript, Postgres 17, Drizzle ORM + drizzle-kit, driver `postgres`, Vitest, Recharts, `exceljs` e `tsx` (importação), Docker Compose.

**Spec:** `docs/superpowers/specs/2026-12-09-controle-veiculo-design.md`; vocabulário em `GLOSSARY.md`; `docs/adr/0001-*.md` e `0002-*.md`.

## Global Constraints

- Nomes de domínio em português, exatamente como em `GLOSSARY.md` (abastecimento, tanque cheio, parcial, intervalo puro/misto, despesa, categoria, vencimento, valor pago, preço de tabela). Interface do usuário em pt-BR.
- Sem login (ADR 0001) e sem fila offline. Nenhum código de autenticação.
- Só dados digitados vão para o banco; km/L, custo por km e economia nunca são colunas (ADR 0002).
- Datas são strings `YYYY-MM-DD` em todo o código e nas colunas `date` (Drizzle `{ mode: 'string' }`). Nunca `Date` para datas de calendário. "Hoje" é injetado nas funções de domínio e calculado no fuso `America/Sao_Paulo`.
- Formato: moeda `R$ 1.234,56`; data `dd/mm/aaaa`; litros com 3 casas; preço/L com 2.
- Valores no banco: litros `numeric(7,3)`, valores em R$ `numeric(10,2)`, preço/L `numeric(6,3)`, odômetro `integer`. Os repositórios devolvem `number`.
- Tipos de combustível: `gasolina_comum`, `gasolina_aditivada`, `etanol`.
- Só um veículo (um registro em `veiculo`), mas toda linha de abastecimento, despesa e vencimento tem `veiculo_id`.
- O app escuta só em `127.0.0.1` na VPS; o banco nunca publica porta.
- Um commit por task, mensagem `feat:`/`chore:` curta.

## Review Focus

Entradas que a spec implica mas que nenhuma task testaria por conta própria; cada uma tem teste na task indicada.

1. Dois abastecimentos no mesmo dia (ordenar por data e depois odômetro) — Task 1.
2. Histórico vazio, com um só abastecimento ou sem nenhum tanque cheio: listas vazias e indicadores `null`, nunca `NaN`, `Infinity` ou exceção — Tasks 1 e 2.
3. Litros ou valor pago zero ou negativos: erro de validação, sem divisão por zero — Task 3.
4. Editar o odômetro de um lançamento antigo para um valor fora da sequência: comparar só com os vizinhos, ignorando o próprio lançamento — Task 3.
5. Vencimentos em fim de mês (31/jan + 1 mês, 29/fev + 12 meses): o dia é ajustado ao último do mês de destino — Task 4.

---

### Task 1: Projeto base e cálculo de consumo

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `.env.example`, `docker-compose.yml` (só Postgres de desenvolvimento), `src/app/layout.tsx`, `src/app/page.tsx` (placeholder)
- Create: `src/domain/tipos.ts`, `src/domain/consumo.ts`
- Test: `src/domain/consumo.test.ts`

**Interfaces:**
- Produces (`src/domain/tipos.ts`):
  - `type TipoCombustivel = 'gasolina_comum' | 'gasolina_aditivada' | 'etanol'`
  - `interface Abastecimento { id: number; data: string; odometro: number; litros: number; valorPago: number; tipo: TipoCombustivel; tanqueCheio: boolean; precoTabela: number | null }`
  - `type NovoAbastecimento = Omit<Abastecimento, 'id'>`
  - `interface Despesa { id: number; data: string; odometro: number | null; categoria: string; descricao: string; valor: number; fornecedor: string | null }`
- Produces (`src/domain/consumo.ts`):
  - `interface Intervalo { inicio: Abastecimento; fim: Abastecimento; km: number; litros: number; kmPorL: number; classificacao: 'puro' | 'misto'; tipo: TipoCombustivel | null }`
  - `calcularIntervalos(abastecimentos: Abastecimento[]): Intervalo[]` — ordena por `data` e depois `odometro`; cada intervalo vai de um tanque cheio ao próximo; `km` = odômetro do fim menos o do início; `litros` = soma dos litros de todos os abastecimentos depois do início até o fim, inclusive (parciais entre eles); `puro` quando todos os abastecimentos do início ao fim têm o mesmo tipo (então `tipo` é esse tipo), senão `misto` com `tipo: null`. Abastecimentos antes do primeiro tanque cheio não geram intervalo.

- [ ] **Step 1: Criar o projeto** — `git init`; `create-next-app` (TypeScript, App Router, sem Tailwind, `src/`); adicionar `vitest`; script `"test": "vitest run"`. `docker-compose.yml` com `postgres:17`, banco `gasolina` e `gasolina_test`, porta 5432. `.env.example` com `DATABASE_URL` e `DATABASE_URL_TEST`.
- [ ] **Step 2: Escrever os testes que falham** em `src/domain/consumo.test.ts`, com o helper `ab(parcial)` que preenche `id: 0, valorPago: 0, tipo: 'gasolina_comum', tanqueCheio: true, precoTabela: null`:
  - `dois tanques cheios: km/L = km ÷ litros do segundo` — lançamentos 2024-08-02/54920/33.2 e 2024-08-16/55270/29.8 → 1 intervalo, `km` 350, `litros` 29.8, `kmPorL` ≈ 11.745 (3 casas), `classificacao` `'puro'`, `tipo` `'gasolina_comum'`.
  - `parcial entre dois cheios soma os litros` — cheio 1000 km/30 L, parcial 1200 km/10 L, cheio 1500 km/30 L → `km` 500, `litros` 40, `kmPorL` 12.5.
  - `troca de tipo entre cheios gera intervalo misto` — etanol e depois gasolina comum → `classificacao` `'misto'`, `tipo` `null`.
  - `parcial de outro tipo no meio torna o intervalo misto`.
  - `ignora o que vem antes do primeiro tanque cheio` — parcial seguido de dois cheios → 1 intervalo.
  - `lista vazia, um só abastecimento ou nenhum cheio → []`.
  - `mesma data ordena por odômetro` — dois lançamentos em 2024-11-16 passados na ordem invertida geram o mesmo resultado que na ordem certa.
- [ ] **Step 3: Rodar `npx vitest run src/domain/consumo.test.ts`** — esperado: FAIL (módulo inexistente).
- [ ] **Step 4: Implementar** `tipos.ts` e `calcularIntervalos` em `consumo.ts` (percurso único sobre a lista ordenada, acumulando litros desde o último cheio).
- [ ] **Step 5: Rodar o mesmo comando** — esperado: PASS, 7 testes.
- [ ] **Step 6: Commit** — `git add . && git commit -m "chore: projeto base e cálculo de consumo"`.

### Task 2: Indicadores e agregações

**Files:**
- Create: `src/domain/indicadores.ts`
- Test: `src/domain/indicadores.test.ts`

**Interfaces:**
- Consumes: `Abastecimento`, `Despesa`, `Intervalo`, `TipoCombustivel` (Task 1).
- Produces (`src/domain/indicadores.ts`):
  - `interface ResumoPeriodo { kmRodados: number; litros: number; gastoCombustivel: number; gastoDespesas: number; precoMedioPorLitro: number | null; custoPorKmCombustivel: number | null; custoTotalUso: number | null }`
  - `resumoPeriodo(abastecimentos: Abastecimento[], despesas: Despesa[], de: string, ate: string): ResumoPeriodo` — considera lançamentos com `de ≤ data ≤ ate`. `kmRodados` = odômetro do último abastecimento no período menos o do último abastecimento anterior a `de` (se não houver, menos o do primeiro do período); 0 se não houver abastecimento no período. `precoMedioPorLitro` = `gastoCombustivel ÷ litros`. Custos por km são `null` quando `kmRodados` é 0. `custoTotalUso` = (combustível + despesas) ÷ km.
  - `consumoPorMes(intervalos: Intervalo[]): { mes: string; kmPorL: number }[]` — agrupa por `YYYY-MM` da data do `fim`; `kmPorL` = soma dos km ÷ soma dos litros do mês; ordenado por mês.
  - `consumoPorTipo(intervalos: Intervalo[]): Record<TipoCombustivel | 'misto', { km: number; litros: number; kmPorL: number | null }>` — as três chaves de tipo mais `misto` sempre presentes; `kmPorL` `null` sem litros.
  - `consumoMedio(intervalos: Intervalo[], ultimos: number): number | null` — soma dos km ÷ soma dos litros dos últimos `ultimos` intervalos; `null` se não houver.

- [ ] **Step 1: Escrever os testes que falham:**
  - `resumoPeriodo de setembro/2024` — abastecimentos 2024-08-16/55270, 2024-09-02/55675 (valorPago 216.83, litros 35.811), 2024-09-17/56037 (valorPago 188.84, litros 31.299); despesa de 300 em 2024-09-10; período 2024-09-01 a 2024-09-30 → `kmRodados` 767, `gastoCombustivel` ≈ 405.67, `custoPorKmCombustivel` ≈ 0.529 (3 casas), `custoTotalUso` ≈ 0.920 (3 casas).
  - `período sem abastecimento` → zeros e custos `null` (sem `NaN`).
  - `um só abastecimento no período e nenhum antes` → `kmRodados` 0 e custos `null`.
  - `consumoPorMes agrupa pelo mês do fim e pondera por litros`.
  - `consumoPorTipo separa puros de misto e devolve as quatro chaves mesmo vazio`.
  - `consumoMedio dos últimos 2 de 3 intervalos`; `consumoMedio([], 5)` → `null`.
- [ ] **Step 2: Rodar `npx vitest run src/domain/indicadores.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** as quatro funções em `src/domain/indicadores.ts`.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: indicadores de período e agregações de consumo"`.

### Task 3: Validação de abastecimento

**Files:**
- Create: `src/domain/validacao.ts`
- Test: `src/domain/validacao.test.ts`

**Interfaces:**
- Consumes: `Abastecimento`, `NovoAbastecimento` (Task 1).
- Produces:
  - `interface ContextoValidacao { capacidadeTanqueL: number | null; hoje: string; editandoId?: number }`
  - `interface ResultadoValidacao { erros: string[]; avisos: string[] }`
  - `validarAbastecimento(novo: NovoAbastecimento, existentes: Abastecimento[], ctx: ContextoValidacao): ResultadoValidacao`
  - Erros: `litros <= 0`; `valorPago <= 0`; existe lançamento (exceto `editandoId`) com data anterior e odômetro maior ou igual ao novo; existe lançamento com data posterior e odômetro menor ou igual ao novo. Mesma data não impõe ordem de odômetro.
  - Avisos: `litros > capacidadeTanqueL` (só se a capacidade for conhecida); `data > hoje`; preço por litro (`valorPago ÷ litros`) mais de 30% acima ou abaixo da média do preço por litro dos 10 últimos lançamentos do mesmo tipo, exigindo pelo menos 3 lançamentos do tipo.

- [ ] **Step 1: Escrever os testes que falham:**
  - `odômetro menor que o do lançamento anterior é erro` e `igual ao anterior é erro`.
  - `odômetro maior que o do lançamento posterior é erro`.
  - `mesma data com odômetros diferentes é aceito`.
  - `litros zero e valor negativo geram erro e não lançam exceção` (Review Focus 3).
  - `editar o odômetro de um lançamento antigo compara só com os vizinhos, ignorando o próprio` — editar o do meio entre 55270 e 56037 para 55700 passa; para 56100 dá erro (Review Focus 4).
  - `litros acima da capacidade avisa; capacidade null não avisa`.
  - `data futura avisa` com `hoje` injetado.
  - `preço/L 69,9 contra média 6,9 avisa; com menos de 3 lançamentos do tipo não avisa`.
  - `lançamento válido devolve { erros: [], avisos: [] }`.
- [ ] **Step 2: Rodar `npx vitest run src/domain/validacao.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** `validarAbastecimento`; mensagens em pt-BR.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: validação de abastecimento"`.

### Task 4: Vencimentos

**Files:**
- Create: `src/domain/vencimentos.ts`
- Test: `src/domain/vencimentos.test.ts`

**Interfaces:**
- Produces:
  - `interface Vencimento { id: number; descricao: string; categoria: string; dataAlvo: string | null; odometroAlvo: number | null; recorrente: boolean; intervaloMeses: number | null; intervaloKm: number | null; valorEstimado: number | null; pago: boolean }`
  - `somarMeses(data: string, meses: number): string` — soma meses de calendário e limita o dia ao último do mês de destino.
  - `situacaoVencimento(v: Vencimento, hoje: string, odometroAtual: number): 'vencido' | 'proximo' | 'ok'` — `vencido` se `dataAlvo < hoje` ou `odometroAtual ≥ odometroAlvo`; `proximo` se faltam até 30 dias ou até 500 km; senão `ok`. Critério de data e de km avaliados independentemente, vale o pior.
  - `gerarProximo(v: Vencimento, paga: { data: string; odometro: number }): Omit<Vencimento, 'id'> | null` — `null` se não recorrente. `dataAlvo` = `somarMeses(base, intervaloMeses)` quando há `intervaloMeses`, onde `base` é `v.dataAlvo` se `intervaloKm` for `null` (vencimento ancorado no calendário, como IPVA) e `paga.data` caso contrário. `odometroAlvo` = `paga.odometro + intervaloKm` quando há `intervaloKm`. `pago: false`.

- [ ] **Step 1: Escrever os testes que falham:**
  - `somarMeses('2025-01-31', 1)` → `'2025-02-28'`; `somarMeses('2024-02-29', 12)` → `'2025-02-28'` (Review Focus 5); `somarMeses('2025-11-15', 3)` → `'2026-02-15'`.
  - `situacao: vencido por data`, `vencido por km`, `proximo por 30 dias`, `proximo por 500 km`, `ok`.
  - `gerarProximo anual ancorado: IPVA com dataAlvo 2026-01-20 pago em 2025-12-10 gera 2027-01-20`.
  - `gerarProximo por km e meses: troca de óleo paga em 2026-12-08 a 76633 km, intervalos 12 meses e 10000 km, gera dataAlvo 2027-12-08 e odometroAlvo 86633`.
  - `gerarProximo não recorrente → null`.
- [ ] **Step 2: Rodar `npx vitest run src/domain/vencimentos.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** as três funções.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: regras de vencimento"`.

### Task 5: Banco de dados e repositório de abastecimentos

**Files:**
- Create: `drizzle.config.ts`, `src/db/schema.ts`, `src/db/client.ts`, `src/db/migrate.ts`, `src/db/seed.ts`, `src/db/repos/abastecimentos.ts`, `src/db/repos/veiculo.ts`
- Test: `src/db/repos/abastecimentos.test.ts` (usa `DATABASE_URL_TEST`; antes de cada teste esvazia as tabelas)

**Interfaces:**
- Consumes: `Abastecimento`, `NovoAbastecimento`, `TipoCombustivel` (Task 1).
- Produces (`src/db/schema.ts`, tabelas Drizzle): `veiculo(id, nome, placa null, ano null, odometro_inicial null, capacidade_tanque_l null)`; `abastecimento(id, veiculo_id, data date, odometro, litros, valor_pago, tipo enum, tanque_cheio, preco_tabela null)`; `categoria(id, nome unique, ativa default true)`; `despesa(id, veiculo_id, data, odometro null, categoria_id, descricao, valor, fornecedor null)`; `vencimento(id, veiculo_id, descricao, categoria_id, data_alvo null, odometro_alvo null, recorrente, intervalo_meses null, intervalo_km null, valor_estimado null, pago default false)`. Tipos e escalas conforme Global Constraints.
- Produces (`src/db/client.ts`): `db` (instância Drizzle a partir de `DATABASE_URL`).
- Produces (`src/db/repos/veiculo.ts`): `obterVeiculo(): Promise<{ id: number; nome: string; placa: string | null; ano: number | null; odometroInicial: number | null; capacidadeTanqueL: number | null }>`; `atualizarVeiculo(dados: Omit<…, 'id'>): Promise<void>`.
- Produces (`src/db/repos/abastecimentos.ts`): `listarAbastecimentos(): Promise<Abastecimento[]>` (ordenado por data e odômetro); `criarAbastecimento(n: NovoAbastecimento): Promise<Abastecimento>`; `atualizarAbastecimento(id: number, n: NovoAbastecimento): Promise<void>`; `excluirAbastecimento(id: number): Promise<void>`. Todos usam o único veículo.

- [ ] **Step 1: Instalar e configurar** `drizzle-orm`, `drizzle-kit`, `postgres`, `dotenv`; criar o schema; `npx drizzle-kit generate` e `src/db/migrate.ts` que aplica as migrações; `src/db/seed.ts` cria o veículo (nome `Meu carro`, demais campos `null`) e as categorias: Manutenção, IPVA, Licenciamento, Seguro, Multas, Estacionamento e pedágio, Lavagem, Outros. Seed e migração são idempotentes. Scripts npm: `db:migrate`, `db:seed`.
- [ ] **Step 2: Escrever os testes que falham** em `abastecimentos.test.ts`:
  - `criar e listar devolve números e a data inalterada` — `data: '2024-12-31'` volta exatamente `'2024-12-31'`; `litros` 33.2 volta como `number`.
  - `listar ordena por data e depois odômetro`.
  - `atualizar e excluir alteram só o lançamento indicado`.
- [ ] **Step 3: Subir o banco e rodar** — `docker compose up -d`, depois `npm run db:migrate` e `npx vitest run src/db/repos/abastecimentos.test.ts` — esperado: FAIL. Se o Docker não estiver disponível na máquina de desenvolvimento, apontar `DATABASE_URL` e `DATABASE_URL_TEST` para um Postgres de desenvolvimento na VPS, via Tailscale.
- [ ] **Step 4: Implementar** os repositórios (mapeando `numeric` string para `number` numa função única `paraNumero`).
- [ ] **Step 5: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 6: Commit** — `git add . && git commit -m "feat: schema Drizzle e repositório de abastecimentos"`.

### Task 6: Script de importação da planilha

**Files:**
- Create: `scripts/mapear-linha.ts`, `scripts/importar-planilha.ts`
- Test: `scripts/mapear-linha.test.ts`
- Modify: `package.json` (script `importar`: `tsx scripts/importar-planilha.ts <caminho.xlsx>`)

**Interfaces:**
- Consumes: `NovoAbastecimento` (Task 1), `criarAbastecimento`, `listarAbastecimentos` (Task 5), `calcularIntervalos` (Task 1).
- Produces (`scripts/mapear-linha.ts`):
  - `interface LinhaPlanilha { data: Date; odometro: number; litros: number; precoCheio: number | null; valorTotal: number; cashback: number | null }`
  - `mapearLinha(l: LinhaPlanilha): NovoAbastecimento` — `data` formatada `YYYY-MM-DD` com os getters **UTC** (o `exceljs` devolve datas à meia-noite UTC); `valorPago = valorTotal − (cashback ?? 0)` arredondado a 2 casas; `precoTabela = precoCheio`; `tipo = 'gasolina_comum'`; `tanqueCheio = false` somente quando `valorTotal` é inteiro e menor que 200, senão `true`.

- [ ] **Step 1: Escrever os testes que falham** em `mapear-linha.test.ts`:
  - `primeira linha: 2024-08-02, 54920, 33.2, preço 6.29, total 208.83, cashback 0` → `data: '2024-08-02'`, `valorPago: 208.83`, `precoTabela: 6.29`, `tipo: 'gasolina_comum'`, `tanqueCheio: true`.
  - `cashback abate o valor pago` — total 228.83, cashback 12 → `valorPago` 216.83.
  - `cashback null conta como zero`.
  - `valor inteiro abaixo de 200 é parcial` — 80 (01/06/2025) e 50 (06/12/2026) → `tanqueCheio: false`.
  - `R$ 200,00 exatos continua tanque cheio`.
  - `data à meia-noite UTC não desloca o dia` — `new Date('2024-08-02T00:00:00Z')` → `'2024-08-02'`.
- [ ] **Step 2: Rodar `npx vitest run scripts/mapear-linha.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** `mapearLinha`.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Implementar `importar-planilha.ts`** — abre a aba `Gasolina` com `exceljs`; para células de fórmula usa `.result` (valor em cache); ignora linhas sem data; recusa rodar se a tabela `abastecimento` já tiver linhas; grava todas em uma transação; no fim imprime: quantidade importada, soma dos valores pagos, soma da coluna `Custo Real (R$)` da planilha (em cache), e o km/L médio calculado por `calcularIntervalos` ao lado da média da coluna `Consumo (km/L)` (só para comparação, pois a planilha não separa parciais). Sai com erro se a contagem não for igual ao número de linhas com data ou se as duas somas diferirem em mais de R$ 0,01.
- [ ] **Step 6: Rodar contra o banco de desenvolvimento** — `npm run importar -- "C:\Users\Robert\OneDrive\Documentos\gasolina.xlsx"` — esperado: `53` abastecimentos, somas iguais, código de saída 0; rodar de novo recusa com mensagem e código de saída diferente de 0.
- [ ] **Step 7: Commit** — `git add . && git commit -m "feat: script de importação da planilha"`.

### Task 7: Tela de abastecimentos

**Files:**
- Create: `src/lib/formato.ts`, `src/app/abastecimentos/page.tsx`, `src/app/abastecimentos/actions.ts`, `src/components/FormAbastecimento.tsx`, `src/components/Navegacao.tsx`
- Modify: `src/app/layout.tsx` (navegação: Início, Abastecimentos, Despesas, Análises, Vencimentos, Configurações; `lang="pt-BR"`), `src/app/globals.css` (layout mobile-first, CSS simples sem framework)
- Test: `src/lib/formato.test.ts`

**Interfaces:**
- Consumes: `validarAbastecimento` (Task 3), repositório de abastecimentos e `obterVeiculo` (Task 5), `calcularIntervalos` (Task 1).
- Produces (`src/lib/formato.ts`): `formatarMoeda(n: number): string`, `formatarData(iso: string): string`, `formatarLitros(n: number): string`, `formatarKmPorL(n: number): string` (2 casas), `hojeSaoPaulo(): string`.
- Produces (`actions.ts`): `salvarAbastecimento(estado: EstadoForm, dados: FormData): Promise<EstadoForm>` e `removerAbastecimento(id: number): Promise<void>` (chama o `excluirAbastecimento` do repositório), com `interface EstadoForm { erros: string[]; avisos: string[] }`. Com erros, não grava e devolve os erros. Com avisos e sem o campo `confirmado=on`, não grava e devolve os avisos para o usuário confirmar; com `confirmado=on` grava. Presença de `id` no formulário significa edição (passa `editandoId` à validação).

- [ ] **Step 1: Escrever os testes que falham** em `formato.test.ts`: `formatarMoeda(216.83)` → `'R$\u00a0216,83'`; `formatarMoeda(1234.5)` → `'R$\u00a01.234,50'`; `formatarData('2024-08-02')` → `'02/08/2024'`; `formatarLitros(33.2)` → `'33,200'`.
- [ ] **Step 2: Rodar `npx vitest run src/lib/formato.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** `formato.ts` com `Intl.NumberFormat('pt-BR')`; `hojeSaoPaulo` usa `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })`.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Implementar a tela** — `page.tsx` (Server Component) lista os lançamentos do mais novo para o mais antigo com data, odômetro, litros, tipo, valor pago, preço/L e, nas linhas que fecham um intervalo, o km/L e a marca puro/misto; botão de editar e de excluir; estado vazio com texto "Nenhum abastecimento ainda". `FormAbastecimento` (Client Component, `useActionState`) com campos data (padrão hoje), odômetro, litros, valor pago, tipo (select), tanque cheio (checkbox marcado por padrão), preço de tabela (opcional), exibindo erros e avisos e o checkbox "Confirmar mesmo assim" quando houver avisos.
- [ ] **Step 6: Verificar no navegador** — `npm run dev`, abrir `/abastecimentos` com os dados importados: aparecem 53 linhas; lançar um abastecimento com odômetro menor que o anterior mostra o erro e não grava; lançar um com litros acima da capacidade (após preencher a capacidade, Task 8) mostra o aviso e grava só depois de confirmar.
- [ ] **Step 7: Commit** — `git add . && git commit -m "feat: tela de abastecimentos"`.

### Task 8: Despesas, categorias e configurações

**Files:**
- Create: `src/db/repos/despesas.ts`, `src/db/repos/categorias.ts`, `src/app/despesas/page.tsx`, `src/app/despesas/actions.ts`, `src/app/configuracoes/page.tsx`, `src/app/configuracoes/actions.ts`
- Test: `src/db/repos/despesas.test.ts`, `src/db/repos/categorias.test.ts`

**Interfaces:**
- Consumes: `Despesa` (Task 1), `obterVeiculo`/`atualizarVeiculo` (Task 5).
- Produces (`categorias.ts`): `interface Categoria { id: number; nome: string; ativa: boolean }`; `listarCategorias(incluirInativas?: boolean): Promise<Categoria[]>`; `criarCategoria(nome: string): Promise<Categoria>`; `renomearCategoria(id: number, nome: string): Promise<void>`; `desativarCategoria(id: number): Promise<void>` (nunca apaga; despesas antigas mantêm a categoria).
- Produces (`despesas.ts`): `interface NovaDespesa { data: string; odometro: number | null; categoriaId: number; descricao: string; valor: number; fornecedor: string | null }`; `listarDespesas(): Promise<Despesa[]>` (mais novas primeiro, `categoria` já com o nome); `criarDespesa(n: NovaDespesa): Promise<Despesa>`; `atualizarDespesa(id: number, n: NovaDespesa): Promise<void>`; `excluirDespesa(id: number): Promise<void>`.

- [ ] **Step 1: Escrever os testes que falham:**
  - `categorias: criar, renomear e listar`; `nome duplicado é recusado`; `desativar esconde da lista padrão mas mantém com incluirInativas` e a despesa antiga continua mostrando o nome da categoria.
  - `despesas: criar com odômetro null e fornecedor null`; `listar devolve categoria pelo nome`; `atualizar e excluir`.
- [ ] **Step 2: Rodar `npx vitest run src/db/repos/despesas.test.ts src/db/repos/categorias.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** os dois repositórios.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Implementar as telas** — `/despesas`: lista com filtro por categoria, formulário (data, categoria, descrição, valor, odômetro e fornecedor opcionais), editar e excluir. `/configuracoes`: dados do veículo (nome, placa, ano, odômetro inicial, capacidade do tanque) e gerenciar categorias (criar, renomear, desativar). Validação simples: valor maior que zero, descrição obrigatória.
- [ ] **Step 6: Verificar no navegador** — preencher a capacidade do tanque em `/configuracoes`, criar uma categoria, lançar uma despesa nela, editar e excluir; desativar a categoria e ver que ela some do formulário mas a despesa antiga mantém o nome.
- [ ] **Step 7: Commit** — `git add . && git commit -m "feat: despesas, categorias e configurações"`.

### Task 9: Tela de vencimentos

**Files:**
- Create: `src/db/repos/vencimentos.ts`, `src/app/vencimentos/page.tsx`, `src/app/vencimentos/actions.ts`
- Test: `src/db/repos/vencimentos.test.ts`

**Interfaces:**
- Consumes: `Vencimento`, `gerarProximo`, `situacaoVencimento` (Task 4); `criarDespesa` (Task 8); `listarAbastecimentos` (Task 5).
- Produces (`vencimentos.ts`): `listarVencimentosAbertos(): Promise<Vencimento[]>` (`pago = false`); `criarVencimento(v: Omit<Vencimento, 'id' | 'pago'>): Promise<Vencimento>`; `excluirVencimento(id: number): Promise<void>`; `marcarComoPago(id: number, pagamento: { data: string; odometro: number; valor: number }): Promise<void>` — em uma única transação: cria a despesa (categoria, descrição e `fornecedor: null` do vencimento), marca `pago = true` e, se recorrente, insere o próximo gerado por `gerarProximo`.

- [ ] **Step 1: Escrever os testes que falham:**
  - `marcarComoPago de vencimento recorrente cria a despesa, marca pago e insere o próximo` — troca de óleo paga em 2026-12-08 a 76633 km por R$ 380, intervalos 12 meses e 10000 km → uma despesa de 380, vencimento original `pago`, novo aberto com `dataAlvo` `'2027-12-08'` e `odometroAlvo` 86633.
  - `marcarComoPago de vencimento único não cria próximo`.
  - `falha ao criar o próximo desfaz a despesa` (transação): forçar erro e conferir que nada foi gravado.
  - `listarVencimentosAbertos ignora os pagos`.
- [ ] **Step 2: Rodar `npx vitest run src/db/repos/vencimentos.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** o repositório.
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Implementar a tela** — `/vencimentos`: lista dos abertos ordenada por urgência (vencido, próximo, ok) usando `situacaoVencimento` com o odômetro do último abastecimento; formulário para criar (descrição, categoria, data alvo e/ou km alvo, recorrente com intervalo em meses e/ou km, valor estimado); botão "Marcar como pago" pedindo data (hoje), odômetro (padrão: o último conhecido) e valor.
- [ ] **Step 6: Verificar no navegador** — criar "IPVA 2027" com data alvo, recorrente a cada 12 meses; marcar como pago e ver o de 2028 aparecer e a despesa em `/despesas`.
- [ ] **Step 7: Commit** — `git add . && git commit -m "feat: tela de vencimentos"`.

### Task 10: Análises e tela inicial

**Files:**
- Create: `src/app/analises/page.tsx`, `src/components/GraficoConsumo.tsx`, `src/components/GraficoPreco.tsx`
- Modify: `src/app/page.tsx` (tela Início)

**Interfaces:**
- Consumes: `calcularIntervalos` (Task 1); `resumoPeriodo`, `consumoPorMes`, `consumoPorTipo`, `consumoMedio` (Task 2); `listarVencimentosAbertos` e `situacaoVencimento` (Tasks 9 e 4); repositórios de abastecimentos e despesas.

- [ ] **Step 1: Instalar `recharts`** e criar os gráficos como Client Components que recebem dados já calculados em props.
- [ ] **Step 2: Implementar `/analises`** — seletor de período por parâmetro de URL (`?periodo=12m|ano|tudo`, padrão `12m`); cartões com custo por km (combustível) e custo total de uso, gasto com combustível, gasto com despesas, litros e preço médio por litro; gráfico de linha do consumo mensal; gráfico de barras do consumo por tipo (gasolina comum, aditivada, etanol, misto); gráfico do preço médio por litro por mês; tabela mensal equivalente à aba "Análise" da planilha (mês, abastecimentos, litros, valor pago, preço médio, km rodados, consumo). Indicadores `null` aparecem como "—".
- [ ] **Step 3: Implementar Início (`/`)** — último abastecimento, consumo médio dos últimos 5 intervalos, gasto do mês corrente (combustível e despesas), até 5 próximos vencimentos com situação. Estados vazios sem erro quando não houver dados.
- [ ] **Step 4: Verificar no navegador** com os dados importados — sem erros no console; consumo médio da ordem de 10 a 13 km/L; com o banco de teste vazio, as duas telas abrem mostrando os estados vazios (Review Focus 2).
- [ ] **Step 5: Commit** — `git add . && git commit -m "feat: análises e tela inicial"`.

### Task 11: Exportação CSV

**Files:**
- Create: `src/lib/csv.ts`, `src/app/api/exportar/abastecimentos/route.ts`, `src/app/api/exportar/despesas/route.ts`
- Modify: `src/app/configuracoes/page.tsx` (links "Exportar abastecimentos" e "Exportar despesas")
- Test: `src/lib/csv.test.ts`

**Interfaces:**
- Produces: `gerarCsv(colunas: string[], linhas: (string | number | null)[][]): string` — separador `;`, quebras `\r\n`, BOM UTF-8 no início, números com vírgula decimal, campos com `;`, aspas ou quebra de linha entre aspas duplas (aspas duplicadas), `null` vira vazio.

- [ ] **Step 1: Escrever os testes que falham:** `começa com BOM e usa ; e CRLF`; `número 6.99 vira 6,99`; `campo com ; e aspas é escapado`; `null vira campo vazio`.
- [ ] **Step 2: Rodar `npx vitest run src/lib/csv.test.ts`** — esperado: FAIL.
- [ ] **Step 3: Implementar** `gerarCsv` e as duas rotas `GET` (cabeçalhos `Content-Type: text/csv; charset=utf-8` e `Content-Disposition: attachment; filename="abastecimentos.csv"` / `despesas.csv`).
- [ ] **Step 4: Rodar o mesmo comando** — esperado: PASS.
- [ ] **Step 5: Verificar** — baixar o CSV de abastecimentos e abrir no Excel: 53 linhas, acentos corretos, colunas separadas.
- [ ] **Step 6: Commit** — `git add . && git commit -m "feat: exportação CSV"`.

### Task 12: PWA, Docker de produção e backup

**Files:**
- Create: `src/app/manifest.ts`, `public/icon-192.png`, `public/icon-512.png`, `Dockerfile`, `docker-compose.prod.yml`, `deploy/backup.sh`, `deploy/README.md`
- Modify: `next.config.ts` (`output: 'standalone'`)

**Interfaces:**
- Consumes: `npm run db:migrate` e `npm run db:seed` (Task 5).

- [ ] **Step 1: Manifesto PWA** — `manifest.ts` com `name: 'Controle de Veículo'`, `short_name: 'Veículo'`, `start_url: '/'`, `display: 'standalone'`, `lang: 'pt-BR'`, `theme_color` e `background_color`, e os dois ícones (192 e 512); gerar ícones simples (fundo sólido e símbolo de bomba de combustível).
- [ ] **Step 2: Docker de produção** — `Dockerfile` em dois estágios (build e runtime com a saída standalone) que roda `db:migrate` e `db:seed` antes de iniciar; `docker-compose.prod.yml` com os serviços `app` (publica só `127.0.0.1:3000:3000`) e `db` (`postgres:17`, volume nomeado, nenhuma porta publicada), `DATABASE_URL` por variável de ambiente e `restart: unless-stopped`.
- [ ] **Step 3: Backup** — `deploy/backup.sh` executa `pg_dump` dentro do container `db`, compacta com gzip em `/var/backups/gasolina/gasolina-AAAAMMDD.sql.gz`, mantém só os 14 mais recentes e, se a variável `COPIA_EXTERNA_CMD` estiver definida, a executa aos domingos passando o arquivo como argumento.
- [ ] **Step 4: Documentar** em `deploy/README.md`: instalação na VPS (`docker compose -f docker-compose.prod.yml up -d --build`), publicação com `tailscale serve --bg 3000`, linha de cron do backup (diária, 03:00), restauração (`gunzip -c arquivo | docker compose exec -T db psql -U … gasolina`), importação inicial da planilha na VPS e instalação do PWA no celular.
- [ ] **Step 5: Verificar o container localmente** — `docker compose -f docker-compose.prod.yml up -d --build`; `curl -s http://127.0.0.1:3000/manifest.webmanifest` devolve o JSON com `Controle de Veículo`; `docker compose -f docker-compose.prod.yml ps` mostra só a porta do app publicada.
- [ ] **Step 6: Verificar backup e restauração** — rodar `deploy/backup.sh`, conferir o `.sql.gz` criado, restaurar em um banco `gasolina_restore` e comparar `select count(*) from abastecimento` nos dois bancos.
- [ ] **Step 7: Commit** — `git add . && git commit -m "chore: PWA, Docker de produção e backup"`.
- [ ] **Step 8: Publicar na VPS** (com o dono): copiar o projeto, subir o compose, rodar o `tailscale serve`, instalar o PWA no celular e fazer o primeiro lançamento real. Perguntar ao dono para onde vai a cópia semanal externa e definir `COPIA_EXTERNA_CMD`; até lá o backup roda só localmente.

---

## Pendências fora do código

- Preencher placa, ano e capacidade do tanque em Configurações depois do primeiro deploy (o aviso de "litros acima da capacidade" só funciona com a capacidade preenchida).
- Corrigir depois, se lembrar, os abastecimentos que foram gasolina aditivada ou etanol, e os parciais que a regra de importação não detectou.
- Definir o destino da cópia semanal fora da VPS.
