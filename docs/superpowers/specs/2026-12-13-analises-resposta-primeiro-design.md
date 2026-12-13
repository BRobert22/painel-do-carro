# Análises: resposta primeiro

## Intenção
A tela atual mostra números e gráficos sem dizer se estão bons ou ruins, e é longa. A nova tela responde primeiro (quanto custa, subiu ou desceu, o que fazer) e deixa o detalhe recolhido.

## Caminhos considerados
- **A. Resposta primeiro (escolhido):** uma página curta com um veredito por bloco. Exige calcular a comparação com o período anterior.
- **B. Abas Custo / Consumo / Preço:** gráficos maiores, mas mais toques e sem visão geral.
- **C. Só acabamento:** rápido, mas continua sem conclusão.

## Blocos, na ordem

1. **Período:** o seletor atual (12 meses, Este ano, Tudo), sem mudança.
2. **Custo por km:** valor total, selo "X% menor/maior que antes", barra combustível × despesas com o R$/km de cada parte, e "R$ total em N km".
3. **Consumo:** último mês com consumo, média do período, selo contra a média e barras mensais, com a última destacada quando estiver abaixo.
4. **Preço do litro:** último preço, mínimo e máximo do período, selo contra a média e uma linha pequena sem eixos.
5. **Etanol ou gasolina:** "Etanol compensa até R$ X / L" e a origem do índice.
6. **Para onde foi:** total, as 3 maiores categorias com valor e percentual, e "Outras N categorias" que abre no lugar.
7. **Resumo mensal:** a tabela atual, fechada até tocar.

No desktop (900px ou mais), os blocos ficam em duas colunas. Os blocos 2 e 7 ocupam a largura toda.

## Regras

- **Comparação do custo por km:**
  - 12 meses: contra os 12 meses anteriores.
  - Este ano: contra o mesmo intervalo do ano passado (1º de janeiro até o mesmo dia).
  - Tudo: sem selo.
  - Sem selo também quando o histórico começa depois do início do período anterior, ou quando algum dos dois períodos não tem km rodado.
  - Se as despesas só começaram a ser lançadas depois do início do período anterior, o selo compara só combustível e diz isso.
- **Combustíveis:** os selos de consumo e preço comparam o último mês com os meses do mesmo combustível (gasolina ou etanol). Mês com os dois, ou sem outro mês do mesmo, fica sem selo.
- **Selos:** diferença menor que 5% aparece como "na média" (ou "estável" no custo), em tom neutro. Verde é favorável: custo menor, consumo maior, preço menor. Amarelo é desfavorável. O texto sempre diz o sentido, sem depender da cor.
- **Média de preço:** litros e valores do período (média ponderada).
- **Etanol:**
  - limite = último preço pago de gasolina (comum ou aditivada) × índice.
  - índice = km/L do etanol ÷ km/L da gasolina, só com intervalos puros de todo o histórico.
  - Sem intervalo puro dos dois, índice 70%, com o texto "regra padrão de 70%".
  - Sem nenhum abastecimento de gasolina, o bloco não aparece.
- **Dados insuficientes:** com menos de dois meses, o bloco mostra o valor que houver e a explicação atual, sem gráfico e sem selo.

## Fora do escopo
Outras telas, mudança no cálculo de consumo ou no custo por km, previsão de gastos, preços de postos.

## O que sai
A tabela "Por combustível" (e com ela o R$/km por combustível e a comparação comum × aditivada) e os dois gráficos de linha grandes.

## Restrições
- Consumo continua sempre calculado (ADR 0002).
- Usar os tokens e classes do design system atual, nos temas claro e escuro.
- Gráficos com texto alternativo, e áreas de toque com o tamanho mínimo atual.

## Aceite
- Testes em `src/lib/analises.test.ts` para a comparação (os três períodos e histórico curto), os selos e o limite do etanol (com histórico e com 70%).
- `docs/screenshots/analises.png` atualizado.

## A cargo de quem implementa
Estrutura dos componentes, barras e linha em SVG ou CSS, e remover `GraficoLinha` e `recharts` se ficarem sem uso.
