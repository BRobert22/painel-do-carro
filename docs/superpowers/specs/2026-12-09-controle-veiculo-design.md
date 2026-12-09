# Controle de Veículo — design

Substitui a planilha `gasolina.xlsx` (53 abastecimentos, 02/08/2024 a 08/12/2026) por um app pessoal de controle de combustível e demais gastos do carro. Vocabulário em [GLOSSARY.md](../../../GLOSSARY.md); decisões duráveis em [ADR 0001](../../adr/0001-sem-login-acesso-via-tailscale.md) e [ADR 0002](../../adr/0002-consumo-sempre-calculado.md).

## Plataforma e hospedagem

- PWA (Next.js, TypeScript) instalável no celular, usado no dia a dia só pelo dono.
- Roda numa VPS pessoal, publicado apenas na rede Tailscale (`tailscale serve`), sem login.
- Banco Postgres na mesma VPS, ORM Drizzle. `docker compose` com app e banco.
- Backup: `pg_dump` diário, 14 cópias, mais uma cópia semanal fora da VPS. Exportação CSV de abastecimentos e despesas.
- Sem modo offline: os lançamentos são feitos depois, já com conexão.

## Modelo

- **Veículo**: um registro (nome, placa, ano, odômetro inicial, capacidade do tanque). Flex.
- **Abastecimento**: data, odômetro, litros, valor pago, tipo (`gasolina_comum`, `gasolina_aditivada`, `etanol`), tanque cheio ou parcial, preço de tabela opcional. Cashback deixa de existir: já vem abatido do valor pago.
- **Consumo**: km/L entre dois tanques cheios consecutivos, somando litros dos parciais do intervalo. Intervalo puro (mesmo tipo do início ao fim) ou misto (tipo mudou). Comparação por tipo usa só os puros. Nada disso é guardado: sempre calculado (ADR 0002).
- **Despesa**: data, odômetro opcional, categoria, descrição, valor, fornecedor opcional. Categorias editáveis: Manutenção, IPVA, Licenciamento, Seguro, Multas, Estacionamento e pedágio, Lavagem, Outros.
- **Vencimento**: por data e/ou km, recorrente (a cada X meses e/ou X km, o que vier primeiro) ou único. Ao marcar como pago cria a despesa e gera o próximo. Sem notificação push.
- **Indicadores**: custo por km só de combustível e custo total de uso (abastecimentos + despesas). Sem depreciação.

## Validações no lançamento de abastecimento

- Erro (recusa): odômetro menor ou igual ao de um lançamento anterior (por data) ou maior ou igual ao de um posterior; litros ou valor pago menores ou iguais a zero.
- Aviso (permite confirmar): litros acima da capacidade do tanque, data futura, preço/L mais de 30% fora da média dos últimos 10 do mesmo tipo.
- Editar e excluir qualquer lançamento sem trava; exclusão apaga de verdade.

## Telas da v1

Início, Abastecimentos, Despesas, Análises, Vencimentos, Configurações (categorias e dados do veículo).

## Importação

Script único, fora do app. Para cada linha da aba "Gasolina": valor pago = valor total − cashback; preço de tabela = preço/L cheio; tipo = gasolina comum; parcial quando o valor total é inteiro e menor que 200 (hoje: 01/06/2025 com R$ 80 e 06/12/2026 com R$ 50). Confere contagem (53) e soma dos valores pagos contra a planilha.

## Fora da v1

Notificação push, vários veículos na interface, multiusuário e login, depreciação, fila offline, leitura de nota por foto, preços de postos.

## Formato

pt-BR: R$ com vírgula, dd/mm/aaaa, fuso de Brasília, litros com 3 casas, preço/L com 2.
