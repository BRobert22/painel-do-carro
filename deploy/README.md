# Publicação na VPS

O app não tem login (ADR 0001): ele só pode ser alcançado pela rede Tailscale. O compose publica a porta do app apenas em `127.0.0.1:3000` e o `tailscale serve` a expõe dentro da tailnet. O banco não publica porta nenhuma.

## Instalação

1. Copie o projeto para a VPS (ex.: `/opt/gasolina`).
2. Crie o `.env` ao lado do `docker-compose.prod.yml` a partir do modelo e troque a senha:
   ```
   cp deploy/.env.prod.example .env
   ```
3. Suba os serviços (o container do app aplica as migrações e o seed antes de iniciar o servidor):
   ```
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. Publique na tailnet:
   ```
   tailscale serve --bg 3000
   ```
   O endereço `https://<maquina>.<tailnet>.ts.net` passa a abrir o app nos dispositivos da tailnet.

## Importação inicial da planilha

Com o banco no ar (e a imagem construída pelo `up -d --build`, que já traz o importador), copie a planilha para a VPS e rode o importador em um container descartável na rede do compose (o `db` não publica porta):

```
docker compose -f docker-compose.prod.yml run --rm --no-deps \
  -v "$PWD/planilha.xlsx:/tmp/planilha.xlsx:ro" \
  app npm run importar -- /tmp/planilha.xlsx
```

O importador recusa rodar se a tabela `abastecimento` já tiver linhas, então uma segunda execução não duplica nada. Depois preencha placa, ano e capacidade do tanque em Configurações.

## Backup

`deploy/backup.sh` faz `pg_dump` dentro do container `db`, compacta em `/var/backups/gasolina/gasolina-AAAAMMDD.sql.gz` e mantém só os 14 arquivos mais recentes. Se `COPIA_EXTERNA_CMD` estiver definida, ele a executa aos domingos, passando o arquivo como argumento.

Cron diário às 03:00 (`crontab -e` como root; ajuste o caminho e a senha):

```
0 3 * * * cd /opt/gasolina && POSTGRES_USER=gasolina /opt/gasolina/deploy/backup.sh >> /var/log/gasolina-backup.log 2>&1
```

O script lê o compose pelo caminho do próprio projeto; `POSTGRES_PASSWORD` não é necessário porque o `pg_dump` roda dentro do container. Se o `.env` define outro `POSTGRES_USER`, exporte-o no cron.

Variáveis opcionais: `BACKUP_DIR`, `DB_SERVICE`, `COMPOSE_FILE`, `COMPOSE_PROJECT`, `DIA_SEMANA` (1 a 7, para testes) e `COPIA_EXTERNA_CMD`.

**Pendência:** o destino da cópia semanal fora da VPS (`COPIA_EXTERNA_CMD`) ainda precisa ser definido pelo dono. Enquanto isso, os backups ficam apenas locais na própria VPS.

## Restauração

Em um banco novo (recomendado, para conferir antes de trocar):

```
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "create database gasolina_restore"
gunzip -c /var/backups/gasolina/gasolina-AAAAMMDD.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina gasolina_restore
```

Para restaurar sobre o banco `gasolina` (substitui todos os dados atuais; confira o arquivo antes):

```
cd /opt/gasolina
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "drop database gasolina with (force)"
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "create database gasolina"
gunzip -c /var/backups/gasolina/gasolina-AAAAMMDD.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d gasolina
docker compose -f docker-compose.prod.yml start app
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d gasolina -c "select count(*) from abastecimento"
```

O dump traz esquema e dados; ao reiniciar, o app reaplica migrações (já aplicadas, nada a fazer) e seed (idempotente).

## Instalar o PWA no celular

Com o celular na tailnet, abra o endereço do `tailscale serve` no navegador. No Android (Chrome): menu, "Instalar app" / "Adicionar à tela inicial". No iPhone (Safari): Compartilhar, "Adicionar à Tela de Início". O app abre em tela cheia com o ícone da bomba de combustível.

## Atualizar

```
git pull   # ou copie os arquivos novos
docker compose -f docker-compose.prod.yml up -d --build
```
Os dados ficam no volume nomeado `pgdata` e sobrevivem à recriação dos containers.
