---
duration: 6
exercise: "01"
question: "Em qual etapa você escolheu os arquivos que entraram no primeiro commit?"
folder: 01-meu-primeiro-repositorio
open: [bolo-de-cenoura.md]
graph: true
---

# Meu primeiro repositório

{.lead}
Crie um repositório para o livro de receitas e registre a primeira versão dos três arquivos.

`git init` `git status` `git add` `git commit -m` `git log`

:::card Ponto de partida
A pasta contém três receitas (`bolo-de-cenoura.md`, `brigadeiro.md`, `pao-de-queijo.md`). Ao executar `git status`, você verá que ela ainda não é um repositório.
:::

<p class="eyebrow">Conceito · snapshots</p>

## Commit é uma foto

<div class="gwrap"><div class="cap">cada commit aponta para o anterior (o pai)</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 376 178" width="376"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c "><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><text class="cap" x="70" y="152">3 receitas</text><text class="cap" x="188" y="152">+ canela</text><text class="cap" x="306" y="152">+ sal</text></svg></div>

{.lead}
Cada commit registra uma versão do projeto, como uma **foto dos arquivos** naquele instante. Também registra a autoria, a data, uma mensagem e a referência ao commit anterior.

:::card Anatomia de um commit
| Campo | O que é |
| --- | --- |
| `hash` | identificador calculado a partir do conteúdo (SHA-1, 40 caracteres; usamos os 7 primeiros) |
| `árvore` | a foto: todos os arquivos daquele momento |
| `pai` | o commit anterior (dois, se for um merge) |
| `autor · data` | quem e quando (por isso o desafio 00) |
| `mensagem` | por que essa mudança existe |
:::

:::note
**Integridade:** mudar um byte de qualquer coisa muda o hash. Um histórico Git não pode ser alterado sem deixar rastro.
:::

<p class="eyebrow">Conceito · o modelo mental de toda a aula</p>

## As três áreas

<div class="flow"><div class="node hi"><b>Diretório de trabalho</b><small>os arquivos que você edita</small></div><div class="arr "><span class="a">→</span>git add</div><div class="node hi"><b>Staging area</b><small>o que entra no próximo commit</small></div><div class="arr "><span class="a">→</span>git commit</div><div class="node hi"><b>Repositório</b><small>.git · o histórico</small></div></div>

::::columns
:::card Diretório de trabalho
É a pasta em que você edita os arquivos. Eles podem estar **untracked** (não rastreados), **modified** (modificados) ou sem alterações em relação ao último commit.
:::
:::card Staging area
É onde você prepara o próximo commit. `git add` copia o estado atual de um arquivo para essa área, permitindo escolher quais mudanças serão registradas.
:::
:::card Repositório
A pasta `.git`: todos os commits, branches e configurações. `git commit` tira a foto do que está na staging.
:::
::::

:::note
**Ciclo de vida de um arquivo:** untracked → `add` → staged → `commit` → committed → você edita → modified → `add` → staged → …
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git init` | cria o .git na pasta atual; a pasta vira um repositório |
| `git status` | o que está untracked, modified e staged |
| `git add <arquivo>` | copia o arquivo para a staging area |
| `git add .` | adiciona tudo o que mudou na pasta atual (e subpastas) |
| `git commit -m "msg"` | tira a foto do que está na staging |
| `git log` | o histórico, do mais novo para o mais antigo |

:::details Leitura opcional na internet
{.links}
- [Pro Git · O que é Git?](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-O-que-%c3%a9-Git%3F)<small>snapshots, integridade, os três estados</small>
- [Pro Git · Obtendo um repositório Git](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Obtendo-um-Reposit%c3%b3rio-Git)<small>git init, git clone</small>
- [Pro Git · Gravando alterações no repositório](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%c3%a7%c3%b5es-no-Reposit%c3%b3rio)<small>status, add, diff, commit, .gitignore, rm</small>
- [Referência · git init](https://git-scm.com/docs/git-init/pt_BR)
- [Referência · git status](https://git-scm.com/docs/git-status/pt_BR)
- [Referência · git add](https://git-scm.com/docs/git-add/pt_BR)<small>inclui -p / --patch</small>
- [Referência · git commit](https://git-scm.com/docs/git-commit/pt_BR)<small>-m, -a, --amend</small>
:::

<p class="eyebrow">Desafio · 6 min</p>

## O desafio

:::steps
1. Crie o repositório. Copie e cole um comando por vez no terminal. Pressione **Enter** depois de cada um. Procure as três receitas em *Untracked files*.

   ```console
   $ git init
   $ git status
   ```

2. Adicione **uma** receita. Veja em que seção ela aparece agora.

   ```console
   $ git add bolo-de-cenoura.md
   $ git status
   ```

3. Adicione as outras duas receitas e faça o primeiro commit.

   ```console
   $ git add .
   $ git commit -m "Cria o livro de receitas"
   ```

4. Confira se o Git mostra *nothing to commit* e um commit no histórico.

   ```console
   $ git status
   $ git log
   ```
:::

:::card Clique em Verificar
As três receitas aparecem no primeiro commit e o `git status` indica uma árvore limpa.
:::

:::note Confira o `git status` depois de cada passo.
Observe a passagem de *Untracked files* para *Changes to be committed* e, após o commit, a mensagem *nothing to commit*.
:::

:::card Missão extra
Use `ls -a` para ver a pasta `.git`, que guarda os dados do repositório. Apagá-la deixa apenas os arquivos da pasta, sem o histórico Git. Mantenha-a para continuar o desafio.
:::
