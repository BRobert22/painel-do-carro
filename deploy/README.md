# Publicação na VPS

O app não tem login (ADR 0001): ele só pode ser alcançado pela rede Tailscale. O compose publica a porta do app apenas em `127.0.0.1:3001` e o `tailscale serve` a expõe dentro da tailnet. O banco não publica porta nenhuma.

## Instalação

1. Copie o projeto para a VPS (ex.: `/opt/painel-do-carro`).
2. Crie o `.env` ao lado do `docker-compose.prod.yml` a partir do modelo e troque a senha. Gere-a com `openssl rand -hex 24` (só hexadecimal: caracteres como `/ @ : # ?` quebrariam a `DATABASE_URL` do compose; evite `openssl rand -base64`):
   ```
   cp deploy/.env.prod.example .env
   openssl rand -hex 24   # cole o resultado em POSTGRES_PASSWORD
   ```
3. Suba os serviços (o container do app aplica as migrações e o seed antes de iniciar o servidor):
   ```
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. Publique na tailnet:
   ```
   tailscale serve status        # veja se algo já usa o HTTPS 443; se sim, use --https=8443 abaixo
   tailscale serve --bg 3001     # (ou: tailscale serve --bg --https=8443 3001)
   ```
   O endereço `https://<maquina>.<tailnet>.ts.net` passa a abrir o app nos dispositivos da tailnet.
5. Confira de verdade: abra o endereço `ts.net` no navegador e faça **um salvamento real** (por exemplo, um abastecimento ou uma despesa) por ele. O Next recusa Server Actions cujo `Origin` não bate com o `Host`/`X-Forwarded-Host`; se aparecer "Invalid Server Actions request", declare o endereço em `next.config.ts` e refaça o build (`up -d --build`):
   ```ts
   const config: NextConfig = {
     output: 'standalone',
     experimental: { serverActions: { allowedOrigins: ['<maquina>.<tailnet>.ts.net'] } },
   }
   ```

## Importação inicial da planilha

Com o banco no ar (e a imagem construída pelo `up -d --build`, que já traz o importador), copie a planilha para a VPS (o arquivo montado precisa ser legível pelo usuário `node`, uid 1000 do container: `chmod 644 planilha.xlsx`; um arquivo de root com modo 600 dá EACCES) e rode o importador em um container descartável na rede do compose (o `db` não publica porta):

```
docker compose -f docker-compose.prod.yml run --rm --no-deps \
  -v "$PWD/planilha.xlsx:/tmp/planilha.xlsx:ro" \
  app npm run importar -- /tmp/planilha.xlsx
```

O importador recusa rodar se a tabela `abastecimento` já tiver linhas, então uma segunda execução não duplica nada. Depois preencha placa, ano e capacidade do tanque em Configurações.

## Backup

`deploy/backup.sh` faz `pg_dump` dentro do container `db`, compacta em `/var/backups/gasolina/gasolina-AAAAMMDD.sql.gz` e mantém só os 14 arquivos mais recentes. Se `COPIA_EXTERNA_CMD` estiver definida, ele a executa aos domingos, passando o arquivo como argumento.

Cron diário às 03:00 (`crontab -e` como root; ajuste o caminho se o projeto não estiver em `/opt/painel-do-carro`; nenhuma senha é necessária):

```
0 3 * * * cd /opt/painel-do-carro && POSTGRES_USER=gasolina /opt/painel-do-carro/deploy/backup.sh >> /var/log/gasolina-backup.log 2>&1
```

O script lê o compose pelo caminho do próprio projeto; `POSTGRES_PASSWORD` não é necessário porque o `pg_dump` roda dentro do container. Se o `.env` define outro `POSTGRES_USER`, exporte-o no cron.

O cron não lê o `.env` nem o seu shell. Para ativar a cópia semanal, defina `COPIA_EXTERNA_CMD` na própria linha do cron, antes do script (ex.: `COPIA_EXTERNA_CMD="rclone copyto"` seguido do destino conforme o seu comando; o arquivo é passado como argumento) ou como linha `COPIA_EXTERNA_CMD=...` no topo do crontab.

Variáveis opcionais: `BACKUP_DIR`, `DB_SERVICE`, `COMPOSE_FILE`, `COMPOSE_PROJECT`, `DIA_SEMANA` (1 a 7, para testes) e `COPIA_EXTERNA_CMD`.

**Pendência:** o destino da cópia semanal fora da VPS (`COPIA_EXTERNA_CMD`) ainda precisa ser definido pelo dono. Enquanto isso, os backups ficam apenas locais na própria VPS.

## Restauração

Os dois caminhos usam `-v ON_ERROR_STOP=1 --single-transaction`: se qualquer comando do dump falhar, nada é aplicado (o `psql` termina com erro) em vez de deixar um banco parcial.

Em um banco novo (recomendado, para conferir antes de trocar):

```
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "create database gasolina_restore"
gunzip -c /var/backups/gasolina/gasolina-AAAAMMDD.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -v ON_ERROR_STOP=1 --single-transaction -U gasolina -d gasolina_restore
```

Para restaurar sobre o banco `gasolina` (substitui todos os dados atuais; confira o arquivo antes). **Antes de apagar, faça um backup novo do banco atual** (`deploy/backup.sh`, ou copie o `.sql.gz` do dia para fora do diretório de retenção): se o dump a restaurar estiver ruim, esse é o único caminho de volta.

```
cd /opt/painel-do-carro
deploy/backup.sh
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "drop database gasolina with (force)"
docker compose -f docker-compose.prod.yml exec -T db psql -U gasolina -d postgres -c "create database gasolina"
gunzip -c /var/backups/gasolina/gasolina-AAAAMMDD.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -v ON_ERROR_STOP=1 --single-transaction -U gasolina -d gasolina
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
