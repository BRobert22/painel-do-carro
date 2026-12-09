# Sem login: o acesso é controlado pela rede Tailscale

O app é de uso pessoal, hospedado numa VPS e publicado apenas na interface do Tailscale (via `tailscale serve`), sem porta aberta na internet. Por isso não há usuário, senha nem sessão: quem alcança o app pela tailnet já é o dono. Se o app algum dia abrir para outras pessoas ou sair da tailnet, a autenticação deve ser adicionada antes.

## Considered Options

- **Login com usuário e senha:** rejeitado por adicionar código, armazenamento de credenciais e recuperação de senha sem ganho real de segurança para um único usuário na tailnet.
