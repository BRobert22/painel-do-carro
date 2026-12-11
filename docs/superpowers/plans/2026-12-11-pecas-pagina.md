# Página de Peças compacta com faixa Atenção — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduzir a carga da tela `/pecas`: faixa "Atenção" no topo (peças e vencimentos), peças em linhas recolhíveis por grupo, selo de recorrência e peças sem registro agrupadas.

**Architecture:** A lógica nova é função pura em `src/lib/pecas-view.ts` (testada com vitest). A tela continua um Server Component; a marcação sai para dois componentes novos (`FaixaAtencao`, `LinhaPeca`) e expandir/recolher usa `<details>` nativo, sem JavaScript no cliente. Sem mudança de banco nem de rotas.

**Tech Stack:** Next.js (App Router, Server Components; leia `node_modules/next/dist/docs/` antes de escrever código, conforme AGENTS.md), TypeScript, vitest, CSS em `src/app/globals.css`.

**Spec:** `docs/superpowers/specs/2026-12-11-pecas-pagina-design.md`

## Global Constraints

- Sem mudança de schema, sem rota nova, sem ligar `Vencimento` a `Peça` no banco.
- Limites da faixa para peças: consumo >= 80% é `proximo`, >= 100% é `vencido` (os mesmos da barra atual).
- A faixa **não deduplica** peça e vencimento: cada item leva etiqueta de origem ("Peça" ou "Vencimento").
- Recorrente = peça com 2 ou mais trocas (`duracoes.length >= 1`).
- Sem JavaScript no cliente: `<details>` nativo. Nenhum `'use client'` novo.
- O link de edição da troca (`/registrar?tipo=manutencao&editar=<id>`) continua no histórico expandido.
- Estado vazio (nenhuma troca no total) igual ao de hoje.
- Textos em português do Brasil; números com `toLocaleString('pt-BR')`, datas com `formatarData`, moeda com `formatarMoeda` (de `src/lib/formato`).
- Faixa vazia mostra "Nada para vencer agora" e o link "Ver vencimentos" (`/vencimentos`).

## Review Focus

1. Vencimento só por km com odômetro desconhecido (`odometro === null`): a página de Vencimentos usa `odometro ?? 0`; a faixa deve fazer o mesmo, sem lançar erro.
2. Peça só com vida útil em meses (ou só em km): o texto da faixa usa o eixo que de fato tem meta.
3. Peça com 2 trocas cuja duração em km é inconsistente (`duracaoMediaKm === null`): o selo "recorrente" aparece sem "dura ~X km".
4. Peça inativa com trocas continua aparecendo, e entra na faixa se estiver perto do limite.
5. Peça sem troca (`emUso === null`) nunca entra na faixa, mesmo com vida útil definida.

---

### Task 1: Lógica pura da faixa, recorrência e "sem registro"

**Files:**
- Modify: `src/lib/pecas-view.ts`
- Test: `src/lib/pecas-view.test.ts`

**Interfaces:**
- Consumes: `ResumoPeca` (`src/domain/pecas.ts`), `Vencimento` e `SituacaoVencimento` (`src/domain/vencimentos.ts`), `detalharVencimento(v, hoje, odometro): { situacao, falta, progresso }` (`src/lib/vencimento-view.ts`).
- Produces (exportados de `src/lib/pecas-view.ts`):
  - `type ItemAtencao = { origem: 'peca' | 'vencimento'; id: number; nome: string; situacao: 'vencido' | 'proximo'; texto: string; progresso: number | null }` — `progresso` de 0 a 1 (pode passar de 1 para peça; o componente limita a 100%).
  - `itensAtencao(resumos: ResumoPeca[], vencimentos: Vencimento[], hoje: string, odometro: number | null): ItemAtencao[]`
  - `ehRecorrente(r: ResumoPeca): boolean`
  - `dividirSemRegistro(resumos: ResumoPeca[]): { comRegistro: ResumoPeca[]; semRegistro: ResumoPeca[] }` — `semRegistro` = `emUso === null` e sem `vidaUtilKm` e sem `vidaUtilMeses`; a ordem de entrada se mantém nos dois.

- [ ] **Step 1: Write the failing tests** em `src/lib/pecas-view.test.ts` (reaproveite os helpers `peca`/`troca` do arquivo; adicione um helper `venc(id, o: Partial<Vencimento>)` com `categoria: 'Manutenção'`, `recorrente: false`, demais campos `null`, `pago: false`). Use `montarPecas` para gerar os resumos, `hoje = '2026-12-11'`, odômetro `80_000`.
  - `itensAtencao`:
    - peça com troca há 9,5 de 12 meses (79%) não entra; com 10 de 12 meses (83%) entra como `proximo`, `origem: 'peca'`, `texto: '10 de 12 meses'`.
    - peça com km 10.500 de 10.000 entra como `vencido`, `texto: '10.500 km de 10.000 km'`.
    - peça só com `vidaUtilKm` (sem meses) usa o texto em km; só com `vidaUtilMeses` usa o texto em meses (Review Focus 2).
    - peça sem troca e com vida útil não entra (Review Focus 5); peça inativa com troca no limite entra (Review Focus 4).
    - vencimento com `situacao` `ok` não entra; `vencido` e `proximo` entram com `origem: 'vencimento'`, `texto` igual a `detalharVencimento(...).falta` (ex.: `'Atrasado 3 dias'`).
    - vencimento só com `odometroAlvo` e `odometro === null` não lança e é tratado com odômetro 0 (Review Focus 1).
    - ordenação: `vencido` antes de `proximo`; dentro da mesma situação, maior `progresso` primeiro; `progresso` nulo por último.
    - mesmo nome como peça e como vencimento aparece duas vezes.
  - `ehRecorrente`: 1 troca → `false`; 2 trocas → `true`; 0 trocas → `false`.
  - `dividirSemRegistro`: peça sem troca e sem meta → `semRegistro`; sem troca mas com `vidaUtilKm` → `comRegistro`; com troca e sem meta → `comRegistro`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/pecas-view.test.ts`
Expected: FAIL (`itensAtencao`, `ehRecorrente`, `dividirSemRegistro` não exportados).

- [ ] **Step 3: Implement** os quatro símbolos em `src/lib/pecas-view.ts` com as assinaturas acima.
  - Peça: consumo = `Math.max(emUso.percentualKm ?? -1, emUso.percentualMeses ?? -1)`; ignorar se `emUso === null` ou consumo < 80; `situacao` = `vencido` se >= 100, senão `proximo`; `progresso` = consumo / 100.
  - Texto da peça: se o eixo de maior consumo é meses → `` `${meses com vírgula decimal} de ${vidaUtilMeses} meses` `` (uma casa só se não for inteiro, ex.: `'10 de 12 meses'`, `'9,5 de 12 meses'`); senão → `` `${km(kmRodados)} de ${km(vidaUtilKm)}` ``, com `km = n.toLocaleString('pt-BR') + ' km'`. Em empate vale o eixo de meses.
  - Vencimento: `detalharVencimento(v, hoje, odometro ?? 0)`; descartar `situacao === 'ok'`.
  - Ordenação: peso `vencido` 0, `proximo` 1; depois `progresso ?? -1` decrescente; depois nome com `localeCompare('pt-BR')`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/pecas-view.test.ts`
Expected: PASS (todos, incluindo os testes antigos de `montarPecas`, `agruparPorGrupo`, `trocaDaDespesa`).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pecas-view.ts src/lib/pecas-view.test.ts
git commit -m "feat(pecas): lógica da faixa Atenção, recorrência e peças sem registro"
```

---

### Task 2: Componentes, CSS e página

**Files:**
- Create: `src/components/FaixaAtencao.tsx`
- Create: `src/components/LinhaPeca.tsx`
- Modify: `src/app/pecas/page.tsx`
- Modify: `src/app/globals.css` (seção nova "Peças" ao fim do bloco de listas, junto de `.concluir summary`)

**Interfaces:**
- Consumes (Task 1): `itensAtencao`, `ehRecorrente`, `dividirSemRegistro`, `ItemAtencao`. De `src/db/repos/vencimentos`: `listarVencimentosAbertos(): Promise<Vencimento[]>`. Já usados na página: `montarPecas`, `agruparPorGrupo`, `listarTrocas`, `listarPecas`.
- Produces:
  - `FaixaAtencao({ itens }: { itens: ItemAtencao[] })` — Server Component. Cabeçalho "Atenção" com link "Ver vencimentos" (`/vencimentos`). Sem itens: uma linha "Nada para vencer agora" com o mesmo link. Cada item: nome, etiqueta de origem ("Peça"/"Vencimento"), `texto`, `.barra` com `data-situacao` e `aria-label` (largura limitada a 100%). Item `vencimento` → `Link` para `/vencimentos`; item `peca` → `<a href="#peca-<id>">`.
  - `LinhaPeca({ resumo, trocas }: { resumo: ResumoPeca; trocas: TrocaListada[] })` — Server Component. `<details id={`peca-${id}`} className="linha-peca">`; `<summary>` com nome (+ " · inativa" quando aplicável: use a mesma regra da página atual, `ativa` vem de `PecaCadastro`, então receba também `ativa: boolean` como prop), km e meses em uso, mini barra, valor da última troca e selo `recorrente` quando `ehRecorrente`: texto `recorrente · dura ~X km` com `duracaoMediaKm` arredondado, ou só `recorrente` quando `duracaoMediaKm === null`. Corpo: vida útil ("Vida útil: 10.000 km ou 12 meses" / "Sem vida útil esperada"), "Durou em média X km" quando houver, e a lista de trocas exatamente como hoje (data, km com "≈" e "estimado", durou, custo/km, código, observação, valor, link de edição com o `aria-label` atual).

- [ ] **Step 1: Criar `LinhaPeca`** movendo para ele o JSX do histórico e do cabeçalho do cartão atual de `page.tsx` (mantenha `km`, `mesesTexto`, a regra de `progresso` e os `data-situacao` da barra). Peça sem troca (`emUso === null`) mostra "Nenhuma troca registrada." no corpo e nenhuma barra.
- [ ] **Step 2: Criar `FaixaAtencao`** conforme a interface acima.
- [ ] **Step 3: CSS** em `globals.css`: `.faixa-atencao` (usa `.cartao`, lista de itens com separador como `.li`), `.etiqueta` (pílula pequena, `--bg-sunken`, texto `--ink-muted`), `.selo-recorrente` (pílula com `--accent-soft` e `--accent`), `.linha-peca summary` (flex, `min-height: var(--touch-min)`, `list-style: none`, esconder `::-webkit-details-marker`, seta que gira com `details[open]`), `.linha-peca[open]` com o corpo recuado, `.sem-registro summary` discreto. Siga os tokens já usados (`--surface`, `--line`, `--space-*`, `--radius-lg`).
- [ ] **Step 4: Reescrever `src/app/pecas/page.tsx`**: buscar também `listarVencimentosAbertos()` no `Promise.all`; calcular `itensAtencao(resumos, vencimentos, hoje, odometro)`; renderizar `<FaixaAtencao>` logo abaixo de `<Confirmacao>` (só quando há troca; o estado vazio permanece como está); para cada grupo, `dividirSemRegistro(doGrupo)`, renderizar as `LinhaPeca` de `comRegistro` e, se houver `semRegistro`, um `<details className="sem-registro">` com resumo "Sem registro (N)" listando os nomes. Remover a grade `.grade.dois` da lista de peças (linhas empilhadas, uma coluna).
- [ ] **Step 5: Verificar tipos e testes**

Run: `npx tsc --noEmit` e `npx vitest run`
Expected: sem erros de tipo; todos os testes passam.

- [ ] **Step 6: Verificar na tela** (`npm run dev`, abrir `/pecas` em largura de celular e de desktop): faixa no topo com link para `/vencimentos`; linhas recolhidas por grupo; expandir mostra o histórico com link de edição funcionando; óleo com selo "recorrente · dura ~13.044 km"; "Correia dentada" e "Bateria" dentro de "Sem registro (N)" quando não têm meta; clicar num item de peça da faixa rola até a linha. Sem erros no console.
- [ ] **Step 7: Commit**

```bash
git add src/components/FaixaAtencao.tsx src/components/LinhaPeca.tsx src/app/pecas/page.tsx src/app/globals.css
git commit -m "feat(pecas): faixa Atenção ligada a Vencimentos e linhas recolhíveis"
```

---

## Self-review

- **Cobertura da spec:** faixa com peças ≥ 80% e vencimentos `vencido`/`proximo`, etiqueta de origem, link para Vencimentos e estado "Nada para vencer agora" (Tasks 1 e 2); linhas compactas com histórico em `<details>` (Task 2); selo recorrente com duração média (Tasks 1 e 2); "Sem registro (N)" por grupo (Tasks 1 e 2); estado vazio inalterado; sem schema/rota nova.
- **Limitação conhecida:** o link `#peca-<id>` da faixa rola até a linha, mas não a expande (abrir `<details>` por âncora exigiria JavaScript, fora do escopo).
- **Consistência de tipos:** `ItemAtencao`, `itensAtencao`, `ehRecorrente` e `dividirSemRegistro` têm a mesma assinatura nas duas tasks.
