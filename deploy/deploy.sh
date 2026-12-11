#!/usr/bin/env bash
# Deploy na VPS: roda como o usuário "deploy", chamado pelo GitHub Actions (ou à mão).
# Atualiza o código para o que está no origin/master, tira um backup, sobe os containers
# e só dá certo se o app responder. Falhou = código de saída diferente de 0.
# Variáveis (opcionais): REPO_DIR, BACKUP_DIR, PORTA, TENTATIVAS, ALVO (commit/tag; padrão origin/master).
set -euo pipefail

# Todo o código fica dentro de main() e a última linha chama main e sai: o bash lê o script
# inteiro antes de executar, então o "git reset --hard" abaixo (que pode trocar este próprio
# arquivo no disco) não corrompe a execução em andamento.
main() {
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_DIR="${REPO_DIR:-$RAIZ}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups-deploy}"
PORTA="${PORTA:-3001}"
TENTATIVAS="${TENTATIVAS:-40}"

cd "$REPO_DIR"
[ -f .env ] || { echo "ERRO: $REPO_DIR/.env não existe (veja deploy/README.md)"; exit 1; }

echo "==> Atualizando o código"
anterior="$(git rev-parse --short HEAD)"
git fetch --prune --tags origin
git reset --hard "${ALVO:-origin/master}"      # esta cópia é só de deploy: nunca tem alterações locais
atual="$(git rev-parse --short HEAD)"
echo "    $anterior -> $atual"

# O pg_dump roda dentro do container db: no primeiro deploy ele ainda não existe.
if docker compose -f docker-compose.prod.yml ps --status running --services | grep -qx db; then
  echo "==> Backup antes de subir (as migrações rodam na partida do app)"
  BACKUP_DIR="$BACKUP_DIR" bash "$REPO_DIR/deploy/backup.sh"
else
  echo "==> Primeiro deploy (banco ainda não está no ar): sem backup"
fi

echo "==> Construindo e subindo"
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Esperando o app responder"
for i in $(seq 1 "$TENTATIVAS"); do
  if curl -fsS "http://127.0.0.1:${PORTA}/manifest.webmanifest" >/dev/null 2>&1; then
    echo "    ok (tentativa $i)"
    docker image prune -f >/dev/null
    echo "==> Deploy concluído: $atual"
    exit 0
  fi
  sleep 3
done

echo "ERRO: o app não respondeu a tempo. Últimas linhas do log:"
docker compose -f docker-compose.prod.yml logs --tail=60 app || true
echo "Para voltar: git -C $REPO_DIR reset --hard $anterior && docker compose -f docker-compose.prod.yml up -d --build"
echo "(o backup anterior ao deploy está em $BACKUP_DIR)"
exit 1
}

main "$@"; exit $?
