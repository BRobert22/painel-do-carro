# Página de Peças: menos carga, mais "o que vai vencer"

Tamanho: mudança pequena (só a tela `/pecas`; sem mudança de banco nem de rotas).

## Intenção
A página de Peças ficou carregada: cada peça é um cartão com o histórico inteiro de trocas, todas pesam
igual e a grade de 2 colunas estica cartões vazios. A primeira pergunta de quem abre a tela é
"o que está para vencer?". A tela deve responder isso no topo e deixar o resto recolhido.

## Objetivos
- Faixa **Atenção** no topo, ligada a Vencimentos.
- Peças em linhas compactas por grupo; histórico só aparece ao expandir.
- Peças recorrentes (2 ou mais trocas) destacadas com a duração média.
- Peças sem troca e sem meta recolhidas numa linha por grupo.

## Não objetivos / anti-objetivos
- Sem mudança de schema, sem rota nova, sem ligar `Vencimento` a `Peça` no banco.
- Não perder o acesso à edição de uma troca (link `editar=` continua no histórico).
- Não depender de JavaScript no cliente: expandir/recolher com `<details>` nativo.

## Abordagens consideradas
1. **Faixa + grupos compactos + histórico recolhido** (escolhida).
2. Lista plana por urgência com grupos como filtro: responde bem "o que vence", mas perde a visão por sistema.
3. Página de detalhe por peça: mais limpa, mas exige rota nova e um clique a mais.

## Design
**Faixa Atenção** (some quando vazia, mostrando só "Nada para vencer agora · Ver vencimentos"):
- Peças com consumo da vida útil >= 80% (mesmos limites da barra de hoje: 80 "próximo", 100 "vencido").
- Vencimentos não pagos com situação `vencido` ou `proximo`, usando `detalharVencimento`.
- Cada item mostra nome, barra e texto ("9,3 de 12 meses", "Faltam 1.688 km") e uma etiqueta de origem
  (Peça / Vencimento). Itens de vencimento levam a `/vencimentos`; itens de peça rolam até a linha da peça.
- Cabeçalho da faixa com link "Ver todos os vencimentos".
- Ordem: atrasados antes de próximos, depois maior consumo.

**Grupos** (ordem fixa de hoje) com uma linha por peça:
`nome · km e meses em uso · mini barra · custo da última troca · seta`. Ao expandir: vida útil,
duração média, e a lista de trocas como hoje (data, km, durou, custo/km, código, observação, link de edição).

**Recorrente**: peça com 2 ou mais trocas ganha selo "recorrente · dura ~X km". Peça com 1 troca fica sem selo.

**Sem registro (N)**: por grupo, peças sem troca e sem vida útil vão para uma linha recolhida.

**Estado vazio** (nenhuma troca no total): igual ao de hoje.

## Minhas decisões (não conversadas)
- A faixa mistura peças e vencimentos reais sem deduplicar: se o mesmo item existir nos dois, aparece duas vezes,
  com a etiqueta de origem. Deduplicar por nome seria frágil ("Óleo e filtro" x "Troca de óleo").
- Limite de 80% reaproveitado da barra atual, sem configuração.
- Lógica da faixa em função pura em `src/lib/pecas-view.ts` (com teste); marcação em componentes novos.

## Fica para quem construir
CSS do `<details>`, textos finos, nome dos componentes, testes além da função pura.
