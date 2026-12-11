# Parcelamento de despesas e controle de peças — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lançar despesas parceladas (cada parcela no mês em que vence) e registrar trocas de peças com km, mostrando quanto cada peça já rodou e a durabilidade entre trocas.

**Architecture:** Parcelas e durabilidade são calculadas em funções puras de domínio (`src/domain/parcelas.ts`, `src/domain/pecas.ts`), nunca gravadas (ADR 0002). `despesa` ganha a coluna `parcelas`; `peca` e `troca` são tabelas novas. Telas e actions seguem o padrão existente (`lib/*-form.ts` valida e decide, `actions.ts` grava, componentes `Form*.tsx`).

**Tech Stack:** Next.js (App Router, server actions), TypeScript, Drizzle + Postgres, Vitest.

**Spec:** [docs/superpowers/specs/2026-12-11-parcelamento-e-pecas-design.md](../specs/2026-12-11-parcelamento-e-pecas-design.md). Vocabulário: [GLOSSARY.md](../../../GLOSSARY.md).

## Global Constraints

- Ler antes de escrever código de página ou action o guia relevante em `node_modules/next/dist/docs/` (AGENTS.md: este Next.js tem mudanças de API).
- Trabalhar na branch `feat/parcelamento-e-pecas`, criada a partir de `master`. Cada commit termina com a linha `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Formato pt-BR: R$ com vírgula, dd/mm/aaaa, fuso de Brasília (`hojeSaoPaulo()`), reaproveitando `src/lib/formato.ts`.
- Parcelas: 1 a 60; dia do mês preservado e limitado ao último dia do mês curto (`somarMeses`); a sobra de centavos vai para a **primeira** parcela; paga = data ≤ hoje, sem marcação manual.
- Despesa com 1 parcela se comporta exatamente como hoje; nenhuma despesa existente muda.
- Troca: km digitado, obrigatório, sem validar contra abastecimentos; aceita data passada; valor opcional.
- Categoria "Manutenção" para a despesa criada por uma Troca; nome casado sem acento e sem diferenciar maiúsculas (como `regraProxima`).
- Testes de repositório usam o banco de teste (`DATABASE_URL_TEST`); rodar com `npx vitest run <arquivo>`. Verificação de tipos: `npx tsc --noEmit`.

## Review Focus

- Parcelamento com dia 31 e fevereiro (inclusive bissexto): parcelas caem no último dia do mês curto e voltam ao dia 31 quando o mês permite — Task 1.
- Valor menor que 1 centavo por parcela (ex.: R$ 0,05 em 10x) deve ser recusado com mensagem, não gravar parcelas de R$ 0,00 — Task 2.
- Troca antiga com km menor que o de uma troca anterior na ordem de datas: durabilidade em km fica vazia (dado inconsistente), sem número negativo e sem quebrar a tela — Task 4.
- Peça sem nenhuma troca e peça desativada que já tem trocas: a primeira aparece com estado vazio, a segunda continua no histórico mas não é oferecida para nova troca — Tasks 4 e 8.
- Editar a Troca para tirar o valor, ou incluir um, remove ou cria a Despesa ligada; excluir a Troca nunca deixa despesa órfã — Task 6.

---

### Task 1: Cálculo de parcelas (domínio)

**Files:**
- Create: `src/domain/parcelas.ts`
- Test: `src/domain/parcelas.test.ts`
- Modify: `src/domain/tipos.ts` (campo `parcelas: number` em `Despesa`)

**Interfaces:**
- Produces:
  - `interface Parcela { numero: number; total: number; data: string; valor: number }`
  - `calcularParcelas(d: { data: string; valor: number; parcelas: number }): Parcela[]`
  - `expandirParcelas(despesas: Despesa[]): Despesa[]` — cada parcela vira uma `Despesa` com o mesmo `id`, `data` e `valor` da parcela e `parcelas: 1` (para não expandir duas vezes); despesa com 1 parcela passa igual.
  - `Despesa.parcelas` (obrigatório).

- [ ] **Step 1: Criar a branch** `git switch -c feat/parcelamento-e-pecas`.
- [ ] **Step 2: Escrever os testes que falham** em `parcelas.test.ts`: (a) R$ 2.400 em 10x a partir de `2026-01-15` → 10 parcelas de 240, datas `2026-01-15` … `2026-10-15`; (b) R$ 100 em 3x → `[33.34, 33.33, 33.33]` somando exatamente 100; (c) `2026-01-31` em 3x → `2026-01-31`, `2026-02-28`, `2026-03-31`; (d) `2028-01-31` em 2x → segunda parcela `2028-02-29`; (e) `parcelas: 1` devolve uma parcela com o valor e a data originais; (f) `expandirParcelas` mantém `id`/`categoria` e põe `parcelas: 1`.
- [ ] **Step 3: Rodar** `npx vitest run src/domain/parcelas.test.ts` → FALHA (módulo inexistente).
- [ ] **Step 4: Implementar** `calcularParcelas` e `expandirParcelas` em `src/domain/parcelas.ts`, em centavos inteiros, datas via `somarMeses` de `./vencimentos` sempre a partir da data da primeira (não encadeada, para o dia 31 voltar). Adicionar `parcelas: number` a `Despesa` em `tipos.ts`.
- [ ] **Step 5: Rodar** o mesmo teste → PASSA.
- [ ] **Step 6: Commit** incluindo `GLOSSARY.md`, o design e este plano: `git add GLOSSARY.md docs src/domain && git commit -m "feat(dominio): cálculo de parcelas de despesa"`.

---

### Task 2: Parcelas na despesa (schema, repositório, formulário)

**Files:**
- Modify: `src/db/schema.ts`, `src/db/repos/despesas.ts`, `src/lib/despesa-form.ts`, `src/components/FormDespesa.tsx`, `src/app/registrar/page.tsx` (valores iniciais e edição), fixtures de testes que montam `Despesa`/`NovaDespesa`
- Generate: nova migração em `drizzle/` via `npm run db:generate`
- Test: `src/db/repos/despesas.test.ts`, `src/lib/despesa-form.test.ts`

**Interfaces:**
- Consumes: `Despesa.parcelas` (Task 1).
- Produces: `despesa.parcelas` (integer, not null, default 1); `NovaDespesa.parcelas: number`; `ValoresDespesa.parcelas: string`; `decidirDespesa` lê o campo `parcelas`.

- [ ] **Step 1: Testes que falham.** Em `despesa-form.test.ts`: `parcelas` vazio vira 1; `"10"` vira 10; `"0"`, `"61"`, `"2,5"` e não numérico geram erro `Parcelas: informe um número inteiro de 1 a 60.`; valor 0,05 com 10 parcelas gera erro `Cada parcela precisa ser de pelo menos R$ 0,01.`. Em `despesas.test.ts`: criar com `parcelas: 10` e listar devolve `parcelas: 10`; criar sem informar devolve 1.
- [ ] **Step 2: Rodar** `npx vitest run src/lib/despesa-form.test.ts src/db/repos/despesas.test.ts` → FALHA.
- [ ] **Step 3: Schema e migração.** Adicionar `parcelas: integer('parcelas').notNull().default(1)` a `despesa`; rodar `npm run db:generate`; conferir que a migração gerada só faz `ADD COLUMN` com default 1.
- [ ] **Step 4: Repositório e validação.** Incluir `parcelas` em `NovaDespesa`, `valores()`, `colunas`, `Linha` e `mapear`; validar em `decidirDespesa` com as mensagens do Step 1; devolver `parcelas` em `ecoarDespesa`.
- [ ] **Step 5: Formulário.** Em `FormDespesa`, campo numérico "Parcelas" (padrão 1, `inputMode="numeric"`) abaixo de Valor, com a legenda "Nx de R$ X,XX" quando N > 1 (rótulo do valor passa a "Valor total" nesse caso). Em `registrar/page.tsx`, preencher `parcelas` na edição e no valor inicial.
- [ ] **Step 6: Regra do vencimento.** Em `salvarDespesa`, a regra "Agendar a próxima" continua partindo de `data` (a da primeira parcela), sem criar um vencimento por parcela.
- [ ] **Step 7: Rodar** os dois testes e `npx tsc --noEmit` → PASSAM sem erros de tipo.
- [ ] **Step 8: Commit** `feat(despesa): número de parcelas`.

---

### Task 3: Indicadores, Histórico e CSV por parcela

**Files:**
- Modify: `src/domain/indicadores.ts` (`resumoPeriodo`), `src/lib/analises.ts` (laço de `categorias`, linha ~131), `src/lib/historico.ts`, `src/app/historico/page.tsx`, `src/app/api/exportar/despesas/route.ts`
- Test: `src/domain/indicadores.test.ts`, `src/lib/analises.test.ts`, `src/lib/historico.test.ts`

**Interfaces:**
- Consumes: `expandirParcelas(despesas: Despesa[]): Despesa[]` (Task 1).

- [ ] **Step 1: Testes que falham.** (a) `resumoPeriodo` com seguro R$ 2.400 em 10x desde `2026-01-15`: o período `2026-02-01`…`2026-02-28` tem `gastoDespesas === 240` e `2026-01-01`…`2026-10-31` tem 2.400; despesa à vista continua igual; (b) `montarAnalises` põe só as parcelas do período em `custoPorCategoria`; (c) `montarHistorico` mantém **uma** linha por despesa e a linha traz `parcelas`.
- [ ] **Step 2: Rodar** os três arquivos de teste → FALHAM.
- [ ] **Step 3: Implementar.** Aplicar `expandirParcelas` no início de `resumoPeriodo` e no laço de categorias de `montarAnalises`; `montarInicio` herda via `resumoPeriodo`. Histórico: a linha ganha o texto "em Nx de R$ X" ao lado da categoria quando `parcelas > 1`, valor exibido é o total. CSV de despesas: coluna `Parcelas` depois de `Valor (R$)`, uma linha por despesa.
- [ ] **Step 4: Rodar** os testes e `npx vitest run` completo → PASSAM.
- [ ] **Step 5: Commit** `feat(analises): custo por parcela no mês do vencimento`.

---

### Task 4: Cálculo de durabilidade de peças (domínio)

**Files:**
- Create: `src/domain/pecas.ts`
- Test: `src/domain/pecas.test.ts`
- Modify: `src/domain/odometro.ts` (+ teste existente se houver)

**Interfaces:**
- Consumes: `diasEntre` de `src/domain/vencimentos.ts`.
- Produces:
  - `interface PecaBase { id: number; nome: string; vidaUtilKm: number | null; vidaUtilMeses: number | null }`
  - `interface TrocaBase { id: number; pecaId: number; data: string; odometro: number; valor: number | null; observacao: string | null }`
  - `interface Duracao { troca: TrocaBase; km: number | null; meses: number; custoPorKm: number | null }` — o que aquela troca durou até a seguinte.
  - `interface EmUso { troca: TrocaBase; kmRodados: number | null; meses: number; percentualKm: number | null; percentualMeses: number | null }`
  - `interface ResumoPeca { peca: PecaBase; duracoes: Duracao[]; emUso: EmUso | null; duracaoMediaKm: number | null }`
  - `resumirPeca(peca: PecaBase, trocas: TrocaBase[], hoje: string, odometroAtual: number | null): ResumoPeca`
  - `odometroAtual(abastecimentos, despesas?, odometroInicial?, trocas?: Pick<TrocaBase,'odometro'>[])` — 4º parâmetro opcional.

- [ ] **Step 1: Testes que falham** em `pecas.test.ts`: (a) óleo trocado a 45.000 km em `2025-03-01` e a 55.000 em `2025-09-01` → uma `Duracao` com `km: 10000`, `meses` ≈ 6.1 (dias ÷ 30,4375, uma casa); (b) a última troca é `emUso`, com `kmRodados = odometroAtual − km da troca` e, com vida útil 10.000 km, `percentualKm` calculado (6.200 → 62); (c) `custoPorKm` = valor ÷ km quando houve valor e troca seguinte, `null` sem valor; (d) troca seguinte com km menor ou igual ao da anterior → `km: null` e `custoPorKm: null`, sem negativo; (e) peça sem trocas → `duracoes: []`, `emUso: null`; (f) trocas fora de ordem de entrada são ordenadas por data, depois por km; (g) `duracaoMediaKm` é a média das durações com km válido, `null` se nenhuma; (h) `odometroAtual` considera também `trocas`.
- [ ] **Step 2: Rodar** `npx vitest run src/domain/pecas.test.ts` → FALHA.
- [ ] **Step 3: Implementar** `resumirPeca` e o 4º parâmetro de `odometroAtual`. `kmRodados` fica `null` quando `odometroAtual` é `null`; sem vida útil, os percentuais são `null`.
- [ ] **Step 4: Rodar** o teste → PASSA.
- [ ] **Step 5: Commit** `feat(dominio): durabilidade de peças`.

---

### Task 5: Tabelas e repositórios de Peça e Troca

**Files:**
- Modify: `src/db/schema.ts`, `src/db/seed.ts`
- Create: `src/db/repos/pecas.ts`, `src/db/repos/trocas.ts`
- Generate: migração em `drizzle/`
- Test: `src/db/repos/pecas.test.ts`, `src/db/repos/trocas.test.ts`

**Interfaces:**
- Produces:
  - Tabelas `peca (id, nome unique sem diferenciar maiúsculas, ativa default true, vida_util_km, vida_util_meses)` e `troca (id, veiculo_id → veiculo, peca_id → peca, data, odometro, observacao, valor numeric(10,2) opcional, despesa_id → despesa opcional)`.
  - `PECAS_PADRAO = ['Óleo e filtro', 'Pneus', 'Pastilhas de freio', 'Bateria', 'Correia dentada']`, semeadas por `semear()` só se `peca` estiver vazia.
  - `pecas.ts`: `listarPecas(incluirInativas = false): Promise<PecaBase[] & { ativa: boolean }[]`, `criarPeca(n: { nome: string; vidaUtilKm: number | null; vidaUtilMeses: number | null })`, `atualizarPeca(id: number, n: mesmo tipo)`, `desativarPeca(id)`, `reativarPeca(id)`, reusando `ehNomeDuplicado` de `categorias.ts`.
  - `trocas.ts`: `NovaTroca { pecaId: number; data: string; odometro: number; observacao: string | null; valor: number | null }`, `listarTrocas(): Promise<TrocaListada[]>` (`TrocaBase` + `peca: string`, `despesaId: number | null`), `criarTroca(n: NovaTroca, categoriaManutencaoId: number)`, `atualizarTroca(id: number, n: NovaTroca, categoriaManutencaoId: number)`, `excluirTroca(id: number)`.

- [ ] **Step 1: Testes que falham.** `pecas.test.ts`: semente cria as 5 peças uma única vez (rodar `semear()` duas vezes); nome duplicado ("óleo e filtro") é recusado; desativar não apaga. `trocas.test.ts`: troca sem valor não cria despesa; com valor cria despesa de Manutenção com a data, o km da troca, `descricao = "Troca: <peça>"` e `despesaId` preenchido; atualizar para tirar o valor apaga a despesa; atualizar para incluir valor cria; atualizar valor/data atualiza a despesa existente; excluir a troca apaga a despesa criada por ela; excluir troca sem despesa não toca em outras despesas. Limpar com `TRUNCATE peca, troca, abastecimento, despesa, vencimento, categoria, veiculo RESTART IDENTITY CASCADE` no `beforeEach`.
- [ ] **Step 2: Rodar** os dois arquivos → FALHAM.
- [ ] **Step 3: Schema, migração e seed.** Definir as tabelas, `npm run db:generate`, conferir o SQL, semear peças.
- [ ] **Step 4: Repositórios.** `criarTroca`, `atualizarTroca` e `excluirTroca` fazem troca e despesa na mesma `db.transaction`. Valor `null` na atualização remove a despesa ligada e zera `despesaId`.
- [ ] **Step 5: Rodar** os testes e `npx tsc --noEmit` → PASSAM.
- [ ] **Step 6: Commit** `feat(db): peças e trocas`.

---

### Task 6: Validação e actions de Troca e de Peça

**Files:**
- Create: `src/lib/troca-form.ts`, `src/lib/peca-form.ts`
- Modify: `src/app/registrar/actions.ts`, `src/app/ajustes/actions.ts`
- Test: `src/lib/troca-form.test.ts`, `src/lib/peca-form.test.ts`

**Interfaces:**
- Consumes: `NovaTroca`, repositórios (Task 5), `criarVencimento` (existente), `somarMeses`.
- Produces:
  - `decidirTroca(dados: FormData, pecasValidas: number[]): { estado: EstadoTroca; gravar: NovaTroca | null; editandoId: number | null; agendar: boolean }` com `EstadoTroca { erros: string[]; valores?: ValoresTroca }` e `ValoresTroca { id; pecaId; data; odometro; valor; observacao }` (todos `string`).
  - `decidirPeca(dados: FormData): { estado: EstadoPeca; gravar: { id: number | null; nome: string; vidaUtilKm: number | null; vidaUtilMeses: number | null } | null }`.
  - `salvarTroca(_e: EstadoTroca, dados: FormData): Promise<EstadoTroca>` e `removerTroca(id: number): Promise<void>` em `registrar/actions.ts`; `salvarPeca(_e: EstadoPeca, dados: FormData)`, `desativarPecaAction(id)`, `reativarPecaAction(id)` em `ajustes/actions.ts`.
  - `COOKIE_TIPO` passa a aceitar o valor `'troca'` (`lembrarTipo`).

- [ ] **Step 1: Testes que falham.** `troca-form`: peça fora da lista, data inválida, km vazio/não inteiro/negativo geram erro específico; valor vazio vira `null`, `"289,90"` vira 289.9, `0` ou negativo gera erro; `observacao` vazia vira `null`; data passada é aceita; `agendar` verdadeiro só quando o campo `agendar` vem preenchido. `peca-form`: nome vazio recusado; vida útil vazia vira `null`, valores não inteiros ou ≤ 0 recusados.
- [ ] **Step 2: Rodar** `npx vitest run src/lib/troca-form.test.ts src/lib/peca-form.test.ts` → FALHAM.
- [ ] **Step 3: Implementar** os dois `decidir*` seguindo `despesa-form.ts` e `configuracoes-form.ts` (usar `texto`, `lerNumero`, `dataValida`).
- [ ] **Step 4: `salvarTroca`.** Busca a categoria cujo nome normalizado é `manutencao` (se faltar ou estiver inativa, devolve o erro `Cadastre a categoria Manutenção para lançar o valor da troca.` só quando houver valor). Cria ou atualiza via repositório. Se `agendar` e a peça tem vida útil, cria um `Vencimento` recorrente com `descricao = "Troca: <peça>"`, `categoria: 'Manutenção'`, `dataAlvo = somarMeses(data, vidaUtilMeses)` quando houver meses, `odometroAlvo = odometro + vidaUtilKm` quando houver km, `intervaloMeses`/`intervaloKm` da peça e `valorEstimado: valor`; peça sem vida útil ignora o agendamento. Em seguida `lembrarTipo('troca')`, `revalidarTudo()` (incluir `'/pecas'`) e `redirect('/pecas?salvo=troca')`. Estender `lembrarTipo` e `tipo-registro` para `'troca'`.
- [ ] **Step 5: Demais actions.** `removerTroca` exclui e redireciona para `/pecas`; actions de peça validam duplicado com `ehNomeDuplicado` ("Já existe uma peça com esse nome.") e revalidam `/ajustes` e `/pecas`.
- [ ] **Step 6: Rodar** os testes e `npx tsc --noEmit` → PASSAM.
- [ ] **Step 7: Commit** `feat(pecas): validação e actions de troca e peça`.

---

### Task 7: Troca no Registrar

**Files:**
- Create: `src/components/FormTroca.tsx`
- Modify: `src/app/registrar/page.tsx`

**Interfaces:**
- Consumes: `salvarTroca`, `removerTroca` (Task 6), `listarPecas`, `listarTrocas` (Task 5), `odometroAtual` com trocas (Task 4).
- Produces: `FormTroca({ valores: ValoresTroca; pecas: { id: number; nome: string; vidaUtil: string | null }[]; ultimoOdometro: number | null; editando: boolean })`.

- [ ] **Step 1: Ler** o guia de server actions e formulários em `node_modules/next/dist/docs/` e conferir como `FormDespesa` usa `useActionState`.
- [ ] **Step 2: Implementar `FormTroca`** no padrão de `FormDespesa`: chips de peça (só ativas, mais a atual ao editar), km da troca (obrigatório, sem sugerir o último odômetro como valor, só como placeholder), data (padrão hoje), valor opcional ("Valor (opcional)"), observação opcional e, quando a peça escolhida tem vida útil, o interruptor "Agendar a próxima" ligado por padrão com a legenda da vida útil da peça.
- [ ] **Step 3: `registrar/page.tsx`.** Tipo `'troca'` como quarta opção em `TIPOS`/`ehTipo`; carregar peças e trocas; `odometroAtual` recebe as trocas; edição por `?editar=<id>` com `BotaoExcluir` ligado a `removerTroca`.
- [ ] **Step 4: Verificar** `npx tsc --noEmit` e abrir `/registrar?tipo=troca` no navegador (`npm run dev`): salvar uma troca sem valor, uma com valor e conferir que a despesa aparece no Histórico; editar tirando o valor e conferir que a despesa some.
- [ ] **Step 5: Commit** `feat(registrar): lançar troca de peça`.

---

### Task 8: Tela Peças, menu e cadastro em Ajustes

**Files:**
- Create: `src/app/pecas/page.tsx`, `src/components/FormPeca.tsx`
- Modify: `src/components/Casca.tsx`, `src/components/Icone.tsx` (ícone `pecas`), `src/app/ajustes/page.tsx`
- Test: `src/lib/pecas-view.test.ts` com `src/lib/pecas-view.ts`

**Interfaces:**
- Consumes: `resumirPeca` (Task 4), repositórios (Task 5), actions de peça (Task 6).
- Produces: `montarPecas(pecas: PecaBase[], trocas: TrocaListada[], hoje: string, odometroAtual: number | null): ResumoPeca[]` em `src/lib/pecas-view.ts` (uma entrada por peça ativa, mais as inativas que têm trocas; ordenadas pela maior fração de vida útil consumida, depois por nome).

- [ ] **Step 1: Teste que falha** em `pecas-view.test.ts`: peça ativa sem trocas aparece com `emUso: null`; peça inativa sem trocas não aparece; peça inativa com trocas aparece; ordenação pela vida útil mais consumida primeiro.
- [ ] **Step 2: Rodar** `npx vitest run src/lib/pecas-view.test.ts` → FALHA; **implementar** `montarPecas`; rodar de novo → PASSA.
- [ ] **Step 3: Ler** o guia de páginas/rotas em `node_modules/next/dist/docs/`; criar `/pecas` (`export const dynamic = 'force-dynamic'`) com um cartão por peça: nome, "X km rodados" desde a última troca, barra de vida útil quando há meta (km e meses), duração média, e a lista de trocas (data, km, quanto durou em km e meses, custo por km quando houver) com link para editar em `/registrar?tipo=troca&editar=<id>`. Estado vazio da peça: "Nenhuma troca registrada" com link para registrar. Respeitar o design system (`tokens.css`, `EstadoVazio`).
- [ ] **Step 4: Menu.** Adicionar `{ href: '/pecas', rotulo: 'Peças', icone: 'pecas' }` em `AREAS` de `Casca.tsx` e o ícone em `Icone.tsx`; conferir que a barra de abas do celular continua com o botão Registrar ao centro (hoje `slice(0, 2)` e `slice(2)`: ajustar para 3 + 2 ou deixar Peças só no menu lateral e em Ajustes, o que couber sem apertar a barra).
- [ ] **Step 5: Ajustes.** Seção "Peças" ao lado de "Categorias de despesa", com `FormPeca` (nome, vida útil em km e em meses, opcionais), e desativar/reativar, no mesmo molde de `FormCategoria`.
- [ ] **Step 6: Verificar** `npx vitest run` completo, `npx tsc --noEmit` e `npm run build`; abrir `/pecas` e `/ajustes` no navegador com dados de uma peça com duas trocas e outra sem trocas, em largura de celular e de desktop.
- [ ] **Step 7: Commit** `feat(pecas): tela de peças e cadastro em ajustes`.

---

## Self-review

- **Cobertura do design:** parcelamento (cálculo, lançamento, indicadores, edição em bloco, vencimento, CSV) → Tasks 1–3; peças e trocas (cálculo, despesa ligada, vencimento, telas, cadastro) → Tasks 4–8. Sem exportação de trocas e sem Início consultando trocas: o design não pede.
- **Consistência de tipos:** `Despesa.parcelas`, `NovaTroca`, `TrocaBase`/`TrocaListada`, `ResumoPeca` e `odometroAtual(…, trocas?)` têm a mesma assinatura em todas as tasks.
- **Decisões do plano (não do design):** média da durabilidade só com durações de km válido; meses em uma casa decimal; ordenação da tela Peças pela vida útil mais consumida.
