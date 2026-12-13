# Análises: resposta primeiro — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer `/analises` para que cada bloco diga se o número está bom ou ruim.

**Architecture:** Os cálculos ficam em funções puras (`src/lib`, `src/domain`) testadas com vitest. A página é um server component que só formata; os dois gráficos viram SVG/CSS no servidor e o `recharts` sai.

**Tech Stack:** Next.js 16, React 19, TypeScript, vitest. CSS em `src/app/globals.css` com os tokens de `tokens.css`.

**Spec:** `docs/superpowers/specs/2026-12-13-analises-resposta-primeiro-design.md`

## Global Constraints

- Antes de escrever código de página, ler o guia relevante em `node_modules/next/dist/docs/` (AGENTS.md).
- Trabalhar no branch `feat/analises-resposta-primeiro`; `master` faz deploy.
- Consumo sempre calculado, nada guardado (ADR 0002). Sem mudança no cálculo de consumo ou de custo por km.
- Textos em pt-BR, temas claro e escuro, alvos de toque com `--touch-min`.
- Selos: menos de 5% de diferença é neutro; o texto diz o sentido sem depender da cor.
- Nenhuma dependência nova.

## Review Focus

1. Período anterior sem despesas lançadas (planilha importada só tinha combustível): o selo compara só combustível, não anuncia custo "dobrado". (Tarefa 2)
2. Abastecimento com data futura não altera o limite do etanol. (Tarefa 3)
3. Preço igual em todos os meses: a linha fica no meio, sem `NaN`. (Tarefa 4)
4. Sobra uma só categoria: "Outra categoria", nunca "Outras 1 categorias". (Tarefa 5)
5. Categoria minúscula mostra "<1%", nunca "0%". (Tarefa 5)

---

### Task 1: Veredito dos selos

**Files:** Create `src/lib/veredito.ts`, `src/lib/veredito.test.ts`

**Produces:**
```ts
export interface Veredito { situacao: 'favoravel' | 'desfavoravel' | 'neutro'; sentido: 'acima' | 'abaixo'; percentual: number }
export function veredito(atual: number, referencia: number, melhor: 'menor' | 'maior'): Veredito | null // null se referencia <= 0
export function textoSelo(v: Veredito, tipo: 'custo' | 'media'): string
```
`percentual` é a diferença absoluta arredondada para inteiro; o limite de 5% é testado antes de arredondar.

- [ ] **Step 1:** `git switch -c feat/analises-resposta-primeiro` e commit do spec e deste plano (`docs: design e plano da nova tela de Análises`).
- [ ] **Step 2:** Escrever os testes:
```ts
expect(veredito(9.5, 10, 'maior')).toEqual({ situacao: 'desfavoravel', sentido: 'abaixo', percentual: 5 })
expect(veredito(9.6, 10, 'maior')?.situacao).toBe('neutro')
expect(veredito(9, 10, 'menor')?.situacao).toBe('favoravel')
expect(veredito(5, 0, 'menor')).toBeNull()
expect(textoSelo(veredito(5, 6, 'menor')!, 'custo')).toBe('17% menor que antes')
expect(textoSelo(veredito(6.6, 6, 'menor')!, 'custo')).toBe('10% maior que antes')
expect(textoSelo(veredito(10, 10, 'menor')!, 'custo')).toBe('estável')
expect(textoSelo(veredito(9.1, 10, 'maior')!, 'media')).toBe('9% abaixo da média')
expect(textoSelo(veredito(11, 10, 'maior')!, 'media')).toBe('10% acima da média')
expect(textoSelo(veredito(10, 10, 'maior')!, 'media')).toBe('na média')
```
- [ ] **Step 3:** `npx vitest run src/lib/veredito.test.ts` → FAIL (módulo não existe).
- [ ] **Step 4:** Implementar; rodar de novo → PASS.
- [ ] **Step 5:** Commit `feat(analises): veredito dos selos`.

### Task 2: Comparação com o período anterior

**Files:** Modify `src/lib/periodo.ts`, `src/lib/analises.ts`, `src/lib/analises.test.ts`

**Consumes:** `veredito` (Task 1), `resumoPeriodo`, `somarMeses`.

**Produces:**
```ts
export function intervaloAnterior(periodo: Periodo, hoje: string): { inicio: string; fim: string } | null
// em Analises:
comparacaoCusto: { base: 'total' | 'combustivel'; veredito: Veredito } | null
```
Intervalos: `12m` → `somarMeses(hoje,-24)` até a véspera de `somarMeses(hoje,-12)`; `ano` → `01-01` do ano anterior até `somarMeses(hoje,-12)`; `tudo` → `null`.

`comparacaoCusto` é `null` se não há intervalo anterior, se o primeiro abastecimento é posterior ao `inicio` anterior, ou se falta o custo de um dos lados. Se o anterior tem `gastoDespesas === 0` e o atual não, `base: 'combustivel'` (compara `custoPorKmCombustivel`); caso contrário `'total'` (`custoTotalUso`).

- [ ] **Step 1:** Testes (usar os helpers `ab` e `desp` do arquivo):
```ts
const doze = [ab(1,'2024-12-01',1000,30,100), ab(2,'2025-06-01',2000,30,600), ab(3,'2026-06-01',3000,30,500)]
const cmp = (a, d, p, hoje) => montarAnalises(a, d, p, hoje).comparacaoCusto

expect(intervaloAnterior('12m','2026-12-09')).toEqual({ inicio: '2024-12-09', fim: '2025-12-08' })
expect(intervaloAnterior('ano','2026-06-20')).toEqual({ inicio: '2025-01-01', fim: '2025-06-20' })
expect(intervaloAnterior('tudo','2026-06-20')).toBeNull()

expect(cmp(doze, [], '12m', '2026-12-09')).toEqual({ base: 'total', veredito: { situacao: 'favoravel', sentido: 'abaixo', percentual: 17 } })
expect(cmp(doze, [], 'tudo', '2026-12-09')).toBeNull()
expect(cmp(doze.slice(1), [], '12m', '2026-12-09')).toBeNull()          // histórico curto
expect(cmp(doze, [desp('2026-07-01',500)], '12m', '2026-12-09')?.base).toBe('combustivel')
expect(cmp(doze, [desp('2025-07-01',400), desp('2026-07-01',500)], '12m', '2026-12-09'))
  .toMatchObject({ base: 'total', veredito: { situacao: 'neutro' } })

const ano = [ab(1,'2024-12-15',1000,30,100), ab(2,'2025-03-01',2000,30,600), ab(3,'2025-09-01',3000,30,900), ab(4,'2026-03-01',4000,30,660)]
expect(cmp(ano, [], 'ano', '2026-06-20')?.veredito).toEqual({ situacao: 'desfavoravel', sentido: 'acima', percentual: 10 })
```
- [ ] **Step 2:** `npx vitest run src/lib/analises.test.ts` → FAIL.
- [ ] **Step 3:** Implementar; → PASS.
- [ ] **Step 4:** Commit `feat(analises): comparação com o período anterior`.

### Task 3: Vereditos de consumo e preço, limite do etanol

**Files:** Create `src/domain/etanol.ts`, `src/domain/etanol.test.ts`; Modify `src/lib/analises.ts`, `src/lib/analises.test.ts`

**Consumes:** `veredito`, `calcularIntervalos`, `consumoPorTipo`.

**Produces:**
```ts
export function limiteEtanol(abastecimentos: Abastecimento[]):
  { limite: number; indice: number; precoGasolina: number; origem: 'historico' | 'padrao' } | null
// em Analises:
vereditoConsumo: Veredito | null   // último de consumoMensal vs consumoMedioPeriodo, melhor 'maior'; null com < 2 meses
vereditoPreco: Veredito | null     // último de precoMensal vs resumo.precoMedioPorLitro, melhor 'menor'; null com < 2 meses
faixaPreco: { min: number; max: number } | null  // sobre precoMensal
etanol: ReturnType<typeof limiteEtanol>
```
`precoGasolina` = `valorPago / litros` do abastecimento de gasolina (comum ou aditivada) mais recente por (data, odômetro). `indice` = km/L do etanol ÷ km/L da gasolina (comum e aditivada somadas: km total ÷ litros total), só intervalos puros de todo o histórico; faltando um lado, `0.7` e `origem: 'padrao'`. `montarAnalises` passa só abastecimentos com `data <= hoje`.

- [ ] **Step 1:** Testes em `etanol.test.ts`:
```ts
const hist = [ab(1,'2026-01-01',1000,30,180), ab(2,'2026-02-01',1300,30,180), ab(3,'2026-03-01',1600,30,120,'etanol'),
  ab(4,'2026-04-01',1800,25,100,'etanol'), ab(5,'2026-05-01',2100,30,171)]
const r = limiteEtanol(hist)!
expect(r.origem).toBe('historico'); expect(r.indice).toBeCloseTo(0.8); expect(r.limite).toBeCloseTo(4.56)
const p = limiteEtanol(hist.slice(0,2))!
expect(p.origem).toBe('padrao'); expect(p.limite).toBeCloseTo(4.2)
expect(limiteEtanol([ab(1,'2026-01-01',1000,30,120,'etanol')])).toBeNull()
```
Em `analises.test.ts`:
```ts
const c = montarAnalises([ab(1,'2026-09-05',1000,30,180), ab(2,'2026-10-05',1360,30,180), ab(3,'2026-11-05',1600,30,180)], [], '12m', '2026-12-09')
expect(c.vereditoConsumo).toEqual({ situacao: 'desfavoravel', sentido: 'abaixo', percentual: 20 })
expect(c.vereditoPreco?.situacao).toBe('neutro'); expect(c.faixaPreco).toEqual({ min: 6, max: 6 })
const f = montarAnalises([ab(1,'2026-11-01',1000,30,180), ab(2,'2027-01-01',1300,30,300)], [], '12m', '2026-12-09')
expect(f.etanol?.precoGasolina).toBeCloseTo(6)
expect(f.vereditoConsumo).toBeNull()
```
- [ ] **Step 2:** `npm test` → FAIL nos novos.
- [ ] **Step 3:** Implementar; `npm test` → PASS.
- [ ] **Step 4:** Commit `feat(analises): vereditos de consumo e preço e limite do etanol`.

### Task 4: Selo, barras e linha

**Files:** Create `src/lib/grafico.ts`, `src/lib/grafico.test.ts`, `src/components/Selo.tsx`, `src/components/Graficos.tsx`; Modify `src/app/globals.css`

**Produces:**
```ts
export function pontosLinha(valores: number[], largura: number, altura: number, margem: number): string // "x,y x,y"
export function Selo({ veredito, tipo, prefixo }: { veredito: Veredito; tipo: 'custo' | 'media'; prefixo?: string })
export function BarrasMensais({ dados, destacarUltima, descricao }: { dados: { rotulo: string; valor: number }[]; destacarUltima: boolean; descricao: string })
export function LinhaPreco({ valores, descricao }: { valores: number[]; descricao: string })
```
Barras começam em zero (`altura = valor / max`), com o primeiro e o último `rotulo` embaixo; a destacada usa `--soon`. `Selo` usa fundo `color-mix(in srgb, <cor> 16%, transparent)` com `--ok`, `--soon` ou `--chart-muted`, e texto `--ink`. Gráficos com `role="img"` e `aria-label={descricao}`. Sem `'use client'`.

- [ ] **Step 1:** Testes:
```ts
expect(pontosLinha([4, 6], 300, 40, 3)).toBe('3,37 297,3')
expect(pontosLinha([5, 5], 300, 40, 3)).toBe('3,20 297,20')
```
- [ ] **Step 2:** `npx vitest run src/lib/grafico.test.ts` → FAIL.
- [ ] **Step 3:** Implementar função, componentes e classes; → PASS e `npx tsc --noEmit` sem erros.
- [ ] **Step 4:** Commit `feat(analises): selo e gráficos compactos`.

### Task 5: Nova página e limpeza

**Files:** Modify `src/app/analises/page.tsx`, `src/lib/analises.ts`, `src/lib/analises.test.ts`, `src/lib/formato.ts`, `src/app/globals.css`, `package.json`, `package-lock.json`, `docs/screenshots/analises.png`; Create `src/lib/formato-percentual.test.ts`; Delete `src/components/GraficoLinha.tsx`

**Consumes:** tudo das Tarefas 1 a 4.

**Produces:**
```ts
export function formatarPercentual(valor: number, total: number): string  // arredondado; "<1%" se 0 < parte < 1%; "0%" se total <= 0
export function rotuloOutras(n: number): string  // 1 → "Outra categoria"; 3 → "Outras 3 categorias"
```

- [ ] **Step 1:** Testes:
```ts
expect(formatarPercentual(6880.33, 13917.12)).toBe('49%')
expect(formatarPercentual(10, 5000)).toBe('<1%')
expect(formatarPercentual(0, 0)).toBe('0%')
expect(rotuloOutras(1)).toBe('Outra categoria')
expect(rotuloOutras(4)).toBe('Outras 4 categorias')
```
Rodar → FAIL; implementar em `formato.ts`; → PASS.

- [ ] **Step 2:** Reescrever a página na ordem do spec ("Blocos, na ordem"), mantendo topo, seletor de período e `EstadoVazio`:
  - Custo por km: `Selo` de `comparacaoCusto` (com `prefixo="Combustível: "` se `base === 'combustivel'`); barra de duas partes (`custoPorKmCombustivel` e a diferença até `custoTotalUso`) com os dois valores escritos; "R$ total em N km"; estado sem dados atual.
  - Consumo: "X km/L em mm/aaaa · média Y"; barra destacada só se `vereditoConsumo.situacao === 'desfavoravel'`.
  - Preço: "R$ X · média de mm/aaaa · de R$ min a R$ max"; `LinhaPreco`.
  - Etanol: "Etanol compensa até R$ X / L"; abaixo, "Pelo seu histórico (NN% do km/L da gasolina), com a gasolina a R$ Y." ou "Regra padrão de 70%, com a gasolina a R$ Y."; some se `etanol === null`.
  - Para onde foi: três primeiras de `custoPorCategoria` com valor e percentual; o resto em `<details>` com `<summary>` = `rotuloOutras(n)`.
  - Resumo mensal: a tabela atual dentro de `<details>` fechado.
  - Consumo, preço, etanol e categorias em `.grade.dois`; custo e resumo em largura total.
  - Com menos de dois meses, consumo e preço mantêm os textos "Dados insuficientes" atuais.
- [ ] **Step 3:** Remover `porCombustivel`, `porTipo`, `CombustivelAnalise`, `TipoConsumo` e `ROTULOS` de `analises.ts` e as asserções de `porTipo` nos testes; apagar `GraficoLinha.tsx`; `npm uninstall recharts`; apagar de `globals.css` as classes que um grep em `src` mostrar sem uso (`.grafico`, `.categoria-barra`).
- [ ] **Step 4:** `npm test && npx tsc --noEmit && npm run build` → tudo passa.
- [ ] **Step 5:** Abrir `/analises` com os dados de demonstração (README, "Dados de demonstração") a 390 px: conferir os três períodos, "Tudo" com muitas barras, tema claro e escuro, e desktop. Sem rolagem horizontal com o resumo fechado. Atualizar `docs/screenshots/analises.png`. Se o banco não subir, registrar que a verificação visual ficou pendente.
- [ ] **Step 6:** Commit `feat(analises): tela com resposta primeiro`.
