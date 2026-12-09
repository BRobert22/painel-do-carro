#!/usr/bin/env bash
# Backup diário do Postgres: dump gzip, retenção de 14 arquivos e cópia externa aos domingos.
# Variáveis (todas opcionais):
#   BACKUP_DIR           destino (padrão /var/backups/gasolina)
#   DB_SERVICE           serviço do compose com o Postgres (padrão db)
#   COMPOSE_FILE         arquivo do compose (padrão docker-compose.prod.yml na raiz do projeto)
#   COMPOSE_PROJECT      nome do projeto do compose (padrão: o do compose)
#   POSTGRES_USER        usuário do banco (padrão gasolina)
#   DIA_SEMANA           1=segunda ... 7=domingo (padrão: date +%u)
#   COPIA_EXTERNA_CMD    comando chamado aos domingos com o arquivo como argumento
set -euo pipefail
umask 077  # os dumps têm dados pessoais: só o dono lê

BACKUP_DIR="${BACKUP_DIR:-/var/backups/gasolina}"
DB_SERVICE="${DB_SERVICE:-db}"
POSTGRES_USER="${POSTGRES_USER:-gasolina}"
DIA_SEMANA="${DIA_SEMANA:-$(date +%u)}"
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$RAIZ/docker-compose.prod.yml}"

compose=(docker compose -f "$COMPOSE_FILE")
if [ -n "${COMPOSE_PROJECT:-}" ]; then compose=(docker compose -p "$COMPOSE_PROJECT" -f "$COMPOSE_FILE"); fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
arquivo="$BACKUP_DIR/gasolina-$(date +%Y%m%d).sql.gz"
tmp="$arquivo.parcial"
trap 'rm -f "$tmp"' EXIT

"${compose[@]}" exec -T "$DB_SERVICE" pg_dump -U "$POSTGRES_USER" gasolina | gzip > "$tmp"
gzip -t "$tmp"
mv "$tmp" "$arquivo"
echo "Backup criado: $arquivo"

# mantém só os 14 mais recentes (o nome com data ordena cronologicamente)
ls -1 "$BACKUP_DIR"/gasolina-*.sql.gz | sort -r | tail -n +15 | while read -r antigo; do
  rm -f -- "$antigo"
done

if [ "$DIA_SEMANA" = "7" ] && [ -n "${COPIA_EXTERNA_CMD:-}" ]; then
  $COPIA_EXTERNA_CMD "$arquivo"
fi
