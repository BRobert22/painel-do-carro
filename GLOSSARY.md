# Controle de Veículo

Registro pessoal dos abastecimentos e demais gastos do carro, com análise de consumo e de custo por km.

## Language

**Veículo**:
O carro controlado pelo app (flex), com placa, ano, odômetro inicial e capacidade do tanque. Por ora existe um só.
_Avoid_: Carro (em código), automóvel

### Abastecimento

**Abastecimento**:
Uma parada no posto em que se compra combustível, com data, odômetro, litros, tipo de combustível e valor pago.
_Avoid_: Fill-up, reabastecimento, compra

**Tipo de combustível**:
Qual combustível foi abastecido: gasolina comum, gasolina aditivada ou etanol.
_Avoid_: Combustível (sozinho), produto

**Tanque cheio**:
Abastecimento em que o tanque foi completado. Só entre dois tanques cheios o consumo (km/L) é calculável com precisão.
_Avoid_: Abastecimento completo

**Abastecimento parcial**:
Abastecimento em que o tanque não foi completado. Seus litros somam ao intervalo entre tanques cheios.
_Avoid_: Meio tanque

**Valor pago**:
O valor efetivamente desembolsado no abastecimento, já com qualquer desconto ou cashback abatido.
_Avoid_: Custo real, cashback

**Preço de tabela**:
Preço por litro anunciado antes de descontos. Campo opcional; serve só para saber quanto o desconto economizou.
_Avoid_: Preço cheio

### Consumo

**Consumo**:
Quilômetros rodados por litro (km/L) entre dois tanques cheios consecutivos, somando os litros de parciais do intervalo.
_Avoid_: Rendimento, média

**Intervalo puro**:
Consumo entre dois tanques cheios cujo tipo de combustível é o mesmo. Só ele entra na comparação por tipo.
_Avoid_: Trecho

**Intervalo misto**:
Consumo entre dois tanques cheios em que o tipo de combustível mudou. Fica num grupo próprio, fora da comparação por tipo.
_Avoid_: Intervalo flex

### Outras despesas

**Despesa**:
Qualquer gasto com o veículo que não é abastecimento, com data, categoria, descrição e valor. Odômetro e fornecedor são opcionais.
_Avoid_: Gasto, custo

**Categoria**:
Classificação de uma despesa (manutenção, IPVA, licenciamento, seguro, multas, estacionamento e pedágio, lavagem, outros). A lista é editável pelo usuário.
_Avoid_: Tipo de despesa

**Vencimento**:
Compromisso futuro do veículo, por data ou por km (IPVA, seguro, troca de óleo). Aparece na tela de próximos vencimentos, sem notificação.
_Avoid_: Lembrete, alerta

### Indicadores

**Custo por km (combustível)**:
Valor pago em abastecimentos dividido pelos km rodados no período.

**Custo total de uso**:
Abastecimentos mais despesas, divididos pelos km rodados no período. Não inclui depreciação.
_Avoid_: Custo real
