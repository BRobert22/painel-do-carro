# Painel do Carro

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

**Parcelamento**:
Despesa paga em prestações (seguro, manutenção grande): um valor total dividido em número fixo de parcelas mensais, a partir da data da primeira. É um bloco só; não se altera uma parcela isolada.
_Avoid_: Financiamento, prestação (sozinho)

**Parcela**:
Cada pagamento de um Parcelamento, com data e valor próprios. Entra nos indicadores no mês em que vence. Vale como paga quando a data passa.
_Avoid_: Prestação

### Peças

**Peça**:
Item do veículo cuja durabilidade se acompanha (óleo do motor, pneus, pastilhas, bateria, correia). Nasce quando é usada pela primeira vez, a partir do Catálogo de peças ou de um nome novo digitado, e pode ter vida útil esperada. Pneus são uma peça só, salvo se o usuário separar dianteiros e traseiros.
_Avoid_: Componente, item

**Catálogo de peças**:
Lista de peças comuns de um carro, agrupadas por sistema (motor, freios, suspensão…), com vida útil típica como sugestão. É a base da busca ao registrar uma Manutenção; o que não está nela se cria digitando o nome.
_Avoid_: Estoque

**Manutenção**:
O que se lança em Registrar para serviços no carro. Com Peça, vira uma Troca; sem peça (mão de obra, revisão), é uma Despesa da categoria Manutenção.
_Avoid_: Serviço

**Troca**:
Registro de que uma Peça foi trocada, com data e o km do odômetro em que ocorreu, digitado pelo usuário (inclusive de trocas anteriores ao app) ou, se vazio, estimado pela data entre dois abastecimentos e marcado como estimado. Pode ter valor, parcelas e observação, e gerar a Despesa correspondente.
_Avoid_: serviço

**Durabilidade**:
Km e meses que uma Peça durou, entre uma Troca e a seguinte. A peça em uso mostra os km rodados desde a última Troca.
_Avoid_: Vida útil (é o valor esperado, não o medido)

**Vida útil esperada**:
Km e/ou meses que o usuário espera de uma Peça. Serve de comparação com a Durabilidade e para agendar o próximo Vencimento.
_Avoid_: Garantia

### Indicadores

**Custo por km (combustível)**:
Valor pago em abastecimentos dividido pelos km rodados no período.

**Custo total de uso**:
Abastecimentos mais despesas, divididos pelos km rodados no período. Não inclui depreciação.
_Avoid_: Custo real
