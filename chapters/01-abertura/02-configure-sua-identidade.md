---
duration: 3
---

# Configure sua identidade

{.lead}
Configurar o **nome e o e-mail** usados para identificar a autoria dos seus commits. O Git precisa desses dados para criar um commit.

`git config --global user.name` `git config --global user.email` `git config --list --show-origin`

::::columns
:::card Onde
Em **qualquer pasta**. A configuração é global: vale para todos os repositórios deste Codespace.
:::
:::card Ficha
`⏱ tempo`
: 3 min

`módulo`
: Abertura · feito junto com o professor

`verificação`
: `check.sh 00`
:::
::::

<p class="eyebrow">Conceito</p>

## Três níveis de configuração

<div class="flow vert"><div class="node dim"><b>--system</b><small>/etc/gitconfig · todos os usuários da máquina · quase nunca (precisa de sudo)</small></div><div class="arr"><span class="a">↓</span>o mais específico tem prioridade</div><div class="node hi"><b>--global</b><small>~/.gitconfig · todos os repositórios do seu usuário · <strong>o que vamos usar</strong></small></div><div class="arr"><span class="a">↓</span></div><div class="node"><b>--local</b><small>.git/config · só aquele repositório · outra identidade num projeto (e-mail do trabalho)</small></div></div>

::::columns
:::card Ver de onde veio cada valor
```console
$ git config --list --show-origin
file:/home/user/.gitconfig  user.name=Ana Lima
file:/home/user/.gitconfig  user.email=ana@exemplo.pt
file:.git/config            core.bare=false
```
:::
:::card O instalador já deixou pronto
| Config | Para quê |
| --- | --- |
| `init.defaultBranch=main` | repositórios novos começam na branch `main` |
| `core.editor=code --wait` | quando o Git precisa de uma mensagem, abre o VS Code em vez do Vim |
| `pull.rebase=false` | `git pull` integra com um merge, como vamos aprender |
:::
::::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git config --global <chave> <valor>` | grava no \~/.gitconfig |
| `git config <chave>` | mostra o valor efetivo na pasta atual |
| `git config --global --list` | lista a configuração global |
| `git config --list --show-origin` | lista tudo, com o arquivo de origem |
| `git config --local --unset <chave>` | remove uma chave do repositório |

:::card Documentação
{.links}
- [Pro Git · Configuração inicial do Git](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-Configura%c3%a7%c3%a3o-inicial-do-Git)<small>identidade, editor, níveis</small>
- [Referência · git config](https://git-scm.com/docs/git-config/pt_BR)<small>manual, pt-BR</small>
- [GitHub Docs · Definir o e-mail de commit](https://docs.github.com/pt/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address)
:::

<p class="eyebrow">Tarefa · 3 min</p>

## O desafio

:::steps
1. Nome (o seu, não o do exemplo):

   ```console
   $ git config --global user.name "Fulano de Tal"
   ```

2. E-mail (**o mesmo da conta GitHub**, para os commits aparecerem no seu perfil):

   ```console
   $ git config --global user.email fulanodetal@exemplo.pt
   ```

3. Confira o que ficou gravado:

   ```console
   $ git config --global --list
   ```
:::

:::warning A verificação recusa valores de exemplo:
`Fulano de Tal`, `Seu Nome`, `voce@…`, `@exemplo.*`. Substitua esses valores pelos seus dados antes de executar os comandos.
:::

::::columns
:::card Verificação
```console
$ check.sh 00
```

Se errar o nome ou o e-mail, rode o comando de novo com o valor correto para substituir o anterior.
:::
:::card Missão extra · prioridade do --local
```console
$ git config --local user.email outro@exemplo.com
$ git config user.email          # sem nível: o que vale aqui
$ git config --global user.email # continua o seu
$ git config --local --unset user.email
```
:::
::::
