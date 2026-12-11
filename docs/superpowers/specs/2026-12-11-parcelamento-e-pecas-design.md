# Parcelamento de despesas e controle de troca de peças — design

Evolução do [design da v1](2026-12-09-controle-veiculo-design.md). Vocabulário em [GLOSSARY.md](../../../GLOSSARY.md): Parcelamento, Parcela, Peça, Troca, Durabilidade, Vida útil esperada. Segue o [ADR 0002](../../adr/0002-consumo-sempre-calculado.md): o banco guarda só o que é digitado; parcelas e durabilidade são calculadas na leitura.

## Intenção

1. Gastos pagos em prestações (seguro, manutenção grande) hoje só cabem como uma despesa única, o que distorce o custo do mês. Quero lançar o total e o número de parcelas e ver cada parcela no mês em que vence.
2. Quero saber quanto já rodei com cada peça e avaliar a durabilidade das peças (óleo trocado aos X mil km, pneu aos Y mil km), comparando uma troca com a anterior.

## Fora do escopo

- Parcelamento de abastecimento (sempre pago na hora).
- Editar, pagar ou excluir uma parcela isolada; juros e atrasos (ajusta-se o total ou refaz o lançamento).
- Controle por roda ou rodízio de pneus (quem quiser cadastra "Pneus dianteiros" e "Pneus traseiros" como peças).
- Converter despesas de Manutenção já existentes em Troca; importar trocas da planilha.
- Notificação push, vários veículos, depreciação (continuam fora, como na v1).

## Parcelamento

**Lançamento.** No formulário de Despesa, além de valor e data: número de parcelas (padrão 1 = à vista). `valor` passa a ser o **total**; `data` é a da **primeira parcela**. O formulário mostra "10x de R$ 240,00".

**Cálculo (nunca gravado).** Parcela i vence i−1 meses depois da primeira, no mesmo dia do mês (dia 31 cai no último dia do mês curto). Valor = total ÷ N em centavos; a sobra de centavos vai para a primeira parcela. Parcela com data até hoje (fuso de Brasília) é "paga"; depois, "a vencer". Sem marcação manual.

**Indicadores.** Custo total de uso, gráficos mensais, Início e Análises passam a somar cada parcela no mês do seu vencimento, não o total na data da primeira. Despesa com 1 parcela se comporta como hoje, então nenhuma despesa existente muda.

**Edição.** Bloco único: editar ou excluir mexe em todas as parcelas, com a confirmação de exclusão que já existe. Para lançar um parcelamento em andamento, basta informar a data da primeira parcela (passada) e o total.

**Próximo vencimento.** Seguro, IPVA e Licenciamento continuam oferecendo "Agendar a próxima" em 12 meses. Num parcelamento, a contagem parte da primeira parcela e cria **um** vencimento.

**Exportação.** O CSV de despesas ganha número de parcelas; a linha continua sendo a despesa (total), não uma por parcela.

## Peças e trocas

**Peça.** Lista editável em Configurações, ao lado das categorias, com nome único (sem diferenciar maiúsculas) e opção de desativar. Já vem com algumas comuns (Óleo e filtro, Pneus, Pastilhas de freio, Bateria, Correia dentada). Cada peça tem, opcionalmente, vida útil esperada em km e/ou meses.

**Troca.** Peça, data, **km da troca** (digitado, obrigatório), observação opcional e valor opcional. O km não é validado contra abastecimentos ou despesas: serve também para trocas anteriores ao app. Aceita data passada.

**Cálculo (nunca gravado).**
- *Durabilidade* de uma peça trocada: km e meses entre duas trocas seguidas da mesma peça. Média e comparação entre trocas na tela da peça.
- *Peça em uso*: km desde a última troca = odômetro atual − km da troca. Odômetro atual é o maior valor lançado entre abastecimentos, despesas e trocas. Com vida útil esperada, mostra "6.200 de 10.000 km" e o mesmo em meses.
- *Custo por km da peça*: valor da troca ÷ km que ela durou, só quando houve valor e uma troca seguinte.
- A primeira troca de uma peça mostra apenas os km em uso, sem durabilidade.

**Despesa ligada.** Com valor informado, a Troca cria uma Despesa de Manutenção e a mantém ligada: editar valor ou data da troca atualiza a despesa; excluir a troca exclui a despesa criada por ela. Sem valor, não há despesa. Despesas existentes nunca são vinculadas a trocas: para uma peça já paga numa despesa, cria-se a Troca sem valor.

**Próximo vencimento.** Se a peça tem vida útil esperada, a troca nova oferece "Agendar a próxima" (ligado por padrão), criando o Vencimento com os km e/ou meses da peça. Isso substitui, para trocas, a regra fixa "10.000 km ou 12 meses" da categoria Manutenção.

## Telas

- **Registrar**: Troca vira a quarta opção ao lado de abastecimento, despesa e vencimento, com a última escolha lembrada.
- **Peças** (nova, no menu): peças em uso com km rodados e barra de vida útil; toque numa peça abre o histórico de trocas e a durabilidade de cada uma.
- **Configurações**: cadastro de peças e vida útil esperada.

## Abordagens consideradas

**Parcelamento.**
- *Contagem de parcelas na própria despesa, parcelas calculadas* (escolhida): uma coluna a mais, sem migração de dados, coerente com o ADR 0002, edição em bloco natural.
- *Gravar N despesas*: indicadores ficam triviais, mas o bloco vira N linhas soltas, corrigir o total exige reescrever todas, e quebra o princípio de só guardar o digitado.
- *Tabela própria de parcelamento*: mais flexível (parcela a parcela), mas é o que ficou fora do escopo e pesa sem necessidade.

**Peças.**
- *Tabelas novas de Peça e Troca* (escolhida): modelo direto, histórico e durabilidade por peça.
- *Estender o Vencimento recorrente*: o Vencimento olha para a frente e some ao ser pago; não guarda o histórico que dá a durabilidade.
- *Texto livre na Despesa*: sem lista de peças, o histórico quebra com grafias diferentes ("óleo", "Óleo motor").

## Modelo de dados

- `despesa`: nova coluna `parcelas` (inteiro, padrão 1, entre 1 e 60 — meu palpite, ajustável).
- `peca`: `id`, `nome` (único sem diferenciar maiúsculas), `ativa`, `vida_util_km` e `vida_util_meses` (ambos opcionais).
- `troca`: `id`, `veiculo_id`, `peca_id`, `data`, `odometro`, `observacao`, `despesa_id` (opcional).
- Migração do Drizzle na pasta `drizzle/`, com as peças iniciais semeadas apenas quando a tabela está vazia, como as categorias.

## Deixado ao construtor

Cálculo das parcelas e da durabilidade em código de domínio puro com testes, ao lado de `consumo.ts` e `vencimentos.ts`. Textos das telas, cores e ícones, ordem das peças, e a forma exata da barra de vida útil seguem o design system atual. Criar e excluir a Troca junto com a Despesa deve ser uma operação atômica.
