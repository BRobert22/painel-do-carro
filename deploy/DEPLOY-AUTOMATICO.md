# Deploy automático (push no `master` → VPS)

Fluxo: você faz merge/push no `master` → o GitHub Actions roda `tsc` e os testes → se passarem, entra na sua tailnet com um nó temporário (tag `tag:ci`) → faz SSH pelo Tailscale na VPS como o usuário `deploy` → `deploy/deploy.sh` atualiza o código, tira um backup, sobe os containers e só termina com sucesso se o app responder.

Nada novo é aberto na internet: a VPS continua sem porta pública e o acesso do CI passa só pela tailnet.

> Faça as fases na ordem. Os arquivos `.github/workflows/deploy.yml` e `deploy/deploy.sh` precisam estar no `master` (fase 4).

---

## Fase 1 — Tailscale (painel de administração)

Entre em https://login.tailscale.com/admin.

### 1.1 Tags e regra de SSH
Em **Access controls** (arquivo de política), garanta estes trechos (mantenha o que já existe; `acls`/`grants` só precisam de ajuste se você já os personalizou — na política padrão "tudo liberado" não precisa):

```jsonc
{
  "tagOwners": {
    "tag:ci":  ["autogroup:admin"],
    "tag:vps": ["autogroup:admin"]
  },
  "ssh": [
    {
      "action": "accept",
      "src":    ["tag:ci"],
      "dst":    ["tag:vps"],
      "users":  ["deploy"]
    }
  ]
}
```

Se a sua política tem `acls`/`grants` restritivos, acrescente: `tag:ci` → `tag:vps:22` (para o CI) e seus dispositivos → `tag:vps:443` (para abrir o app via `tailscale serve`).

### 1.2 OAuth client do CI
No painel atual do Tailscale isso fica em **Settings → Trust credentials** (antes chamado "OAuth clients"): **+ Credential → OAuth**.
- Escopos: **Devices → Core → Write** e **Keys → Auth Keys → Write**.
- Tag: **`tag:ci`** (ela precisa já existir na política, fase 1.1).
- Copie o **Client ID** e o **Client secret** (o secret só aparece uma vez).

Não há nenhum "app" do Tailscale para instalar no GitHub: a ligação é só esse par de credenciais, guardado como segredos do repositório (fase 3.1) e usado pela action no workflow.

### 1.3 Nome da VPS
Em **Machines**, anote o nome (MagicDNS) da VPS, ex.: `vps` ou `minha-vps.tailXXXX.ts.net`. Será o segredo `VPS_HOST`.

---

## Fase 2 — VPS

Como root (ou com `sudo`).

### 2.1 Usuário de deploy
```bash
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy      # atenção: quem está no grupo docker é, na prática, root da máquina
mkdir -p /opt/painel-do-carro && chown deploy:deploy /opt/painel-do-carro
```

### 2.2 Chave só de leitura para o `git pull` (deploy key)
```bash
sudo -iu deploy
ssh-keygen -t ed25519 -N "" -C "vps-deploy-painel" -f ~/.ssh/painel_deploy
cat >> ~/.ssh/config <<'EOF'
Host github.com
  IdentityFile ~/.ssh/painel_deploy
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts
ssh-keygen -lf ~/.ssh/known_hosts      # confira a impressão digital com a publicada na documentação do GitHub
cat ~/.ssh/painel_deploy.pub           # copie esta linha
```
No GitHub: repositório **painel-do-carro → Settings → Deploy keys → Add deploy key**, cole a linha, **deixe "Allow write access" desmarcado**.

### 2.3 Clonar e configurar (ainda como `deploy`)
```bash
git clone git@github.com:BRobert22/painel-do-carro.git /opt/painel-do-carro
cd /opt/painel-do-carro
cp deploy/.env.prod.example .env
chmod 600 .env
openssl rand -hex 24        # cole o resultado em POSTGRES_PASSWORD, editando o .env (nano .env)
```

### 2.4 Primeira subida à mão (valida tudo antes de automatizar)
```bash
docker compose -f docker-compose.prod.yml up -d --build
curl -fsS http://127.0.0.1:3001/manifest.webmanifest   # deve devolver o JSON "Painel do Carro"
```
Depois, importe a planilha e faça o restante conforme `deploy/README.md` (importação da planilha, backup).

### 2.5 Publicar na tailnet, ativar o Tailscale SSH e etiquetar a VPS (como root)
```bash
tailscale serve status          # se algo já usa o HTTPS 443, acrescente --https=8443 ao comando abaixo
tailscale serve --bg 3001
tailscale up --ssh --advertise-tags=tag:vps
```
- Se o `tailscale up` reclamar de flags ausentes, repita o comando incluindo as que ele listar.
- Ao receber a tag `tag:vps`, a máquina deixa de pertencer a um usuário e a chave dela não expira mais — é o esperado para servidor.
- Teste de dentro de um nó com `tag:ci` só é possível pelo CI (fase 4); do seu PC, o app abre em `https://<maquina>.<tailnet>.ts.net`.

### 2.6 Backup diário (se ainda não fez)
Cron do **root**, conforme `deploy/README.md` (seção Backup). O deploy faz um backup extra antes de cada publicação, em `~deploy/backups-deploy` (14 mais recentes).

---

## Fase 3 — GitHub (repositório `BRobert22/painel-do-carro`)

### 3.1 Segredos
**Settings → Secrets and variables → Actions → New repository secret** (ou pelo terminal, com o `gh` já autenticado):

| Segredo | Valor |
|---|---|
| `TS_OAUTH_CLIENT_ID` | Client ID da fase 1.2 |
| `TS_OAUTH_SECRET` | Client secret da fase 1.2 |
| `VPS_HOST` | Nome da VPS na tailnet (fase 1.3) |

```powershell
gh secret set TS_OAUTH_CLIENT_ID -R BRobert22/painel-do-carro
gh secret set TS_OAUTH_SECRET    -R BRobert22/painel-do-carro
gh secret set VPS_HOST           -R BRobert22/painel-do-carro
```
(cada comando pede o valor; ele não fica no histórico do shell)

### 3.2 Ambiente `producao` (recomendado)
**Settings → Environments → New environment → `producao`**. Opcional: marque **Required reviewers** com você mesmo para o deploy esperar uma aprovação sua a cada push.

### 3.3 Proteger o `master`
Quem consegue dar push no `master` consegue rodar código na sua VPS. Por isso:
- Ative a **verificação em duas etapas** na conta do GitHub.
- Em **Settings → Branches → Add rule** para `master`: exigir pull request e bloquear push forçado (recomendado).

---

## Fase 4 — Publicar o workflow e testar

1. Envie ao `master` os arquivos `.github/workflows/deploy.yml`, `deploy/deploy.sh` e este guia (commit + push). O push já dispara o workflow.
2. Acompanhe em **Actions → Testes e deploy**. O job `testes` deve ficar verde; o job `deploy` entra na tailnet e executa o script na VPS.
3. Se o deploy falhar na primeira vez, repita sem novo commit em **Actions → Testes e deploy → Run workflow**.
4. Confirme: abra o app em `https://<maquina>.<tailnet>.ts.net` e faça **um salvamento real** (o Next pode recusar "Invalid Server Actions request" se o `Origin` não bater — ajuste de `allowedOrigins` descrito em `deploy/README.md`, passo 5).

---

## Dia a dia
- Merge no `master` → deploy automático. O resultado aparece na aba Actions (e por e-mail, se você ativar as notificações do GitHub).
- **Backup antes de cada deploy:** `~deploy/backups-deploy/`.
- **Voltar uma versão:** `git revert` do commit problemático no `master` (gera novo deploy). Em emergência, na VPS como `deploy`:
  ```bash
  cd /opt/painel-do-carro
  git reset --hard <commit-bom>
  docker compose -f docker-compose.prod.yml up -d --build
  ```
  Migrações que alteram/apagam dados não voltam sozinhas; para isso use a restauração do backup (`deploy/README.md`).

## Problemas comuns
| Sintoma | Causa provável |
|---|---|
| Job `deploy` falha em "Entrar na tailnet" | `TS_OAUTH_CLIENT_ID/SECRET` errados, ou o client sem a tag `tag:ci` / sem escopo Auth Keys Write |
| `tailscale ssh` pede autenticação ou nega | A regra `ssh` da fase 1.1 não cobre `tag:ci` → `tag:vps` com o usuário `deploy`; ou a VPS não foi etiquetada/`--ssh` não está ativo |
| `Host key verification failed` / não acha o host | `VPS_HOST` com nome errado; confira em Machines |
| `git fetch` falha na VPS | Deploy key não cadastrada, ou `known_hosts` sem o GitHub (fase 2.2) |
| `permission denied ... docker.sock` | Usuário `deploy` fora do grupo `docker` (fase 2.1); precisa abrir nova sessão depois de `usermod` |
| "O app não respondeu a tempo" | Veja o log impresso pelo script; geralmente `.env` sem senha ou migração falhando |

## Limitações (honestidade)
- O fluxo foi escrito mas **não foi testado contra a sua VPS nem contra o Tailscale**: a primeira execução deve ser acompanhada por você (fase 4).
- `tailscale/github-action@v3` e as opções do `tailscale ssh` seguem a documentação atual; se o Tailscale mudar os nomes dos parâmetros, o job `deploy` acusa na primeira falha.
