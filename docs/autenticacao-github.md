# Entrar no GitHub

Em **Antes de começar**, clique em **Conectar GitHub**. Entre na sua conta, confira as permissões e autorize o Git Credential Manager no navegador. Volte ao curso e confira seu nome de usuário. Se fechou o navegador por engano, clique em **Cancelar** e tente de novo.

Use o endereço HTTPS dos comandos da aula. Enquanto o login estiver válido, o Git e o GitHub CLI usam a mesma sessão. Você precisa de acesso ao repositório para ler arquivos privados ou publicar commits. O desafio 00 só configura o nome e o e-mail dos commits.

Os desafios 06 e 07 usam um repositório privado na sua conta. No 16, o fork e o pull request são públicos. Os outros 14 desafios funcionam sem internet.

A sessão dura até 24 horas e vale para esta versão do curso. Se o GitHub recusar a conexão, clique em **Reconectar**. Para sair antes, clique em **Desconectar**. Em computadores compartilhados, saia também da conta no navegador.

## Como o curso abre o navegador

O [Git Credential Manager](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/environment.md#GCM_GITHUB_AUTHMODES) vem no Portable Git. Quando `github.client_id` está vazio, o aplicativo usa o modo `browser` e [desativa o armazenamento do GCM](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/credstores.md#passthroughno-op-no-credential-store) com `GCM_CREDENTIAL_STORE=none`. A extensão valida a conta e guarda a sessão no perfil do curso.

## Para quem prefere usar um aplicativo OAuth próprio

Preencha `github.client_id` apenas se quiser substituir o login padrão. Nesse caso, o login usa o **Device Flow** do OAuth: o aluno recebe um código, cola em `github.com/login/device` e autoriza. Esse fluxo precisa só do **Client ID** do aplicativo, que é público. O *client secret* nunca vai para o executável.

### OAuth App

Funciona com repositórios novos e forks sem nenhuma instalação extra na conta do aluno.

1. No GitHub, abra **Settings → Developer settings → OAuth Apps → New OAuth App** (na conta ou na organização do curso).
2. Preencha:
   - **Application name:** `Curso de Git` (é o nome que o aluno vê ao autorizar);
   - **Homepage URL:** a página do curso;
   - **Authorization callback URL:** a mesma página (o Device Flow não usa callback, mas o campo é obrigatório).
3. Marque **Enable Device Flow** e clique em **Register application**.
4. Copie o **Client ID** para o `course.yml`:

   ```yaml
   github:
     client_id: Ov23li0000000000000   # o Client ID do OAuth App
     scope: repo                       # inclui o repositório privado do 06
     session_hours: 24
   ```

5. Gere um novo `GitCourse.exe` (`build\build.ps1`).

A permissão `repo` inclui repositórios privados. Confira as permissões da conta de aula antes de autorizar.

### Alternativa: GitHub App

Um GitHub App emite tokens que **expiram sozinhos em cerca de 8 horas** e tem permissões finas (Contents e Pull requests: *Read and write*). Em troca, o aluno precisa **instalar o app na própria conta** com acesso a "All repositories" (ou aos repositórios do curso), senão o push num repositório recém-criado é recusado.

1. **Settings → Developer settings → GitHub Apps → New GitHub App**, com **Enable Device Flow** marcado, sem webhook, permissões de repositório *Contents* e *Pull requests* em *Read and write*, e **Expire user authorization tokens** ligado.
2. Coloque o Client ID (`Iv23…`) em `github.client_id`; o `scope` é ignorado por GitHub Apps.

Quando o token de 8 horas vence antes do prazo do curso, o GitCourse pede para conectar de novo e **mantém o prazo original** de 24 horas.

Sem `client_id`, o painel omite as opções de conexão.

## Como funciona no computador do aluno

```text
Conectar GitHub ─► navegador (GCM ou código) ─► token no SecretStorage do VSCodium (DPAPI do Windows)
                                               │
git push ─► git-credential-gitcourse ─► broker local (127.0.0.1, segredo por sessão) ─► confere o prazo ─► token
gh ...   ─► tools/bin/gh ─────────────► broker local ──────────────────────────────────► GH_TOKEN só para esse processo
```

- **Prazo absoluto:** `expiresAt = primeiro login + session_hours`. Reabrir o app não estende o prazo. A verificação acontece ao iniciar, a cada pedido de credencial, quando a janela volta ao foco (depois de suspender o notebook) e a cada 30 segundos. Ao vencer, o token é apagado.
- **Desconectar** apaga o token e os metadados na hora.
- **Git isolado do computador:** o terminal do curso usa `GIT_CONFIG_GLOBAL` (um gitconfig só do curso) e `GIT_CONFIG_NOSYSTEM=1`, que ignora o gitconfig do Portable Git e o gerenciador de credenciais dele. O ajudante `gitcourse` só atende `https://github.com` e responde `quit=1` quando não há sessão: o Git não pede senha nem tenta outro ajudante. O Git Credential Manager de uma instalação de Git do computador não é usado.
- **GitHub CLI sem login próprio:** `gh auth login` e `gh auth setup-git` são bloqueados no terminal do curso; cada comando `gh` recebe o token só no próprio ambiente.
- **Nada em texto puro:** o token não aparece em `progress.json`, no gitconfig, em URLs de remotos, no histórico do shell nem no Diagnóstico do curso. O `auth\session.json` guarda só o login e as datas.

## Limites (modelo de ameaça)

| Risco | O que o GitCourse faz | O que não cobre |
|---|---|---|
| Login esquecido em computador compartilhado | prazo de 24 h; botão Desconectar | alunos que dividem a **mesma conta do Windows** veem os mesmos laboratórios; prefira uma conta do Windows por aluno |
| Token vazado em logs ou remotos | ajudante de credenciais, sem token em arquivos ou argumentos | o próprio aluno pode inspecionar os processos dele e ver o token durante o uso |
| Uso do token depois do prazo | o cliente apaga o token no prazo | sem um servidor, o token de um **OAuth App** continua válido no GitHub até ser revogado (Settings → Applications → Revoke); tokens de **GitHub App** expiram sozinhos em ~8 h |
| Credencial de fora do curso | `GIT_CONFIG_NOSYSTEM`, `GIT_CONFIG_GLOBAL` e `GH_CONFIG_DIR` próprios | logins do navegador, chaves SSH ou um Git instalado no Windows usados **fora** do terminal do curso |
| Relógio do computador adiantado/atrasado | o prazo usa o relógio local | um prazo à prova de alteração do relógio exige o servidor abaixo |

### Revogação no servidor (próximo passo)

Para que o GitHub recuse o token exatamente no prazo, mesmo com o computador desligado, é preciso um pequeno serviço com o *client secret*: ele faz a troca do código, guarda `createdAt/expiresAt` e chama `DELETE /applications/{client_id}/token` no fim da sessão. O cliente já centraliza todo acesso no broker (`extension/src/auth`), que é o ponto para trocar o token local por um pedido a esse serviço.
