---
duration: 3
exercise: "00"
question: "Como o Git identifica quem fez um commit?"
openGitConfig: true
graph: false
---

# Configure sua identidade

{.lead}
Escolha o nome e o e-mail que vão aparecer nos seus commits. Esses dados ficam no perfil do curso.

`git config --global user.name` `git config --global user.email` `git config --list --show-origin`

:::card Ponto de partida
O arquivo de configuração abre ao lado do desafio. A cada comando, confira o que mudou nele.
:::

<p class="eyebrow">Conceito</p>

## Três níveis de configuração

<div class="flow vert"><div class="node dim"><b>--system</b><small>gitconfig da instalação do Git · todos os usuários da máquina · quase nunca (precisa de administrador)</small></div><div class="arr"><span class="a">↓</span>o mais específico tem prioridade</div><div class="node hi"><b>--global</b><small>~/.gitconfig · todos os repositórios do seu usuário · <strong>o que vamos usar</strong></small></div><div class="arr"><span class="a">↓</span></div><div class="node"><b>--local</b><small>.git/config · só aquele repositório · outra identidade num projeto (e-mail do trabalho)</small></div></div>

::::columns
:::card Ver de onde veio cada valor
```console
$ git config --list --show-origin
file:C:/Users/ana/.gitconfig  user.name=Ana Lima
file:C:/Users/ana/.gitconfig  user.email=ana@exemplo.pt
file:.git/config              core.bare=false
```
:::
:::card O GitCourse já deixou pronto
| Config | Para quê |
| --- | --- |
| `init.defaultBranch=main` | repositórios novos começam na branch `main` |
| `core.editor=code --wait` | quando o Git precisa de uma mensagem, abre o editor do curso em vez do Vim |
| `pull.rebase=false` | `git pull` integra com um merge, como vamos aprender |
:::
::::

:::note No GitCourse, o --global é do curso.
O curso aponta a variável `GIT_CONFIG_GLOBAL` para um arquivo próprio, no perfil do GitCourse: o `--global` funciona como no seu `~/.gitconfig`, mas não altera o Git que você usa fora do curso.
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git config --global <chave> <valor>` | grava no \~/.gitconfig |
| `git config <chave>` | mostra o valor efetivo na pasta atual |
| `git config --global --list` | lista a configuração global |
| `git config --list --show-origin` | lista tudo, com o arquivo de origem |
| `git config --local --unset <chave>` | remove uma chave do repositório |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Configuração inicial do Git](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-Configura%c3%a7%c3%a3o-inicial-do-Git)<small>identidade, editor, níveis</small>
- [Referência · git config](https://git-scm.com/docs/git-config/pt_BR)<small>manual, pt-BR</small>
- [GitHub Docs · Definir o e-mail de commit](https://docs.github.com/pt/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address)
:::

<p class="eyebrow">Desafio · 3 min</p>

## O desafio

:::steps
1. Copie o comando e cole no terminal. Troque `SEU NOME` pelo seu nome, mantenha as aspas e pressione **Enter**.

   ```console
   $ git config --global user.name "SEU NOME"
   ```

2. Substitua `SEU EMAIL` pelo seu e-mail. Para publicar sem expor seu endereço pessoal, use o e-mail `noreply` do GitHub. Para praticar, você pode usar um endereço como `ana@curso.test`.

   ```console
   $ git config --global user.email "SEU EMAIL"
   ```

3. Confira os dois valores. É normal os comandos anteriores terminarem sem mostrar nada.

   ```console
   $ git config --global user.name
   $ git config --global user.email
   ```
:::

:::card Clique em Verificar
Nome e e-mail do curso configurados. Se errar, repita só o comando que quer corrigir.
:::

:::note Identidade e login
O nome e o e-mail identificam seus commits. Para entrar na conta, clique em **Conectar GitHub** em **Antes de começar**.
:::
