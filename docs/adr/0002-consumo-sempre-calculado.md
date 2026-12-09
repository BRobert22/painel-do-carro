# O banco guarda só o que é digitado; consumo e custos são sempre calculados

Diferente da planilha, que gravava km rodados, consumo, custo real e economia em colunas, o banco guarda apenas os dados lançados (data, odômetro, litros, valor pago, tipo, cheio/parcial, preço de tabela). Km/L, custo por km e demais indicadores são derivados na leitura. Assim, corrigir um odômetro ou excluir um lançamento antigo nunca deixa números velhos nos intervalos vizinhos.

## Consequences

- Toda a lógica de consumo (tanque cheio, parcial, intervalo puro e misto) vive em código de domínio testável, não em colunas do banco.
- Se o volume de dados crescer a ponto de pesar, o cálculo pode ser cacheado, mas o cache nunca é a fonte da verdade.
