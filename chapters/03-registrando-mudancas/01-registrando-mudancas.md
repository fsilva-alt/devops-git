---
duration: 6
exercise: "02"
question: "Por que uma mudança some de git diff depois de git add?"
folder: 02-registrando-mudancas
open: [bolo-de-cenoura.md]
graph: true
---

# Registrando mudanças

{.lead}
Edite uma receita e compare as mudanças antes e depois de usar `git add`. Qual delas vai entrar no próximo commit?

`git diff` `git add` `git diff --staged` `git commit -m` `git log --oneline`

:::card Ponto de partida
Um repositório com um único commit e as três receitas.
:::

<p class="eyebrow">Conceito</p>

## Dois diffs, duas perguntas

<div class="flow"><div class="node"><b>Diretório de trabalho</b><small>o que você editou</small></div><div class="arr"><span class="a">⇄</span><strong>git diff</strong><br>"o que mudei e ainda não adicionei?"</div><div class="node hi"><b>Staging area</b><small>o que vai para o commit</small></div><div class="arr"><span class="a">⇄</span><strong>git diff --staged</strong><br>"o que exatamente vai entrar?"</div><div class="node"><b>HEAD</b><small>o último commit</small></div></div>

:::card
```console
$ git diff
diff --git a/bolo-de-cenoura.md b/bolo-de-cenoura.md
@@ -8,3 +8,4 @@
 - 2 xícaras de farinha de trigo
 - 1 colher de sopa de fermento em pó
+ - 1 pitada de canela
```
:::

:::note
**Depois do `git add`**, a mudança deste exemplo está na staging area: `git diff` fica vazio e `git diff --staged` passa a mostrá-la.
:::

:::note
**Antes de fazer o commit**, confira `git diff --staged` para revisar as mudanças que serão registradas.
:::

<p class="eyebrow">Conceito · boa mensagem de commit</p>

## Mensagens que explicam

:::card Complete a frase "Este commit…"
{.lead}
*Adiciona* canela ao bolo de cenoura<br>*Corrige* temperatura do forno<br>*Remove* ingrediente duplicado<br>*Ajusta* porções do pão de queijo
:::

`✓ curta e específica`
: primeira linha com até \~50 caracteres; o quê e, se couber, por quê

`✓ verbo no presente`
: "Adiciona", não "Adicionei" nem "Adicionando"

`✗ "ajustes"`
: não informa o que mudou e dificulta a consulta ao histórico

`✗ "wip", "teste", "asdf"`
: não descrevem a mudança; no desafio 10, você verá como isso dificulta a investigação

:::card Ver o histórico resumido
```console
$ git log --oneline
7d2e9b1 Ajusta tempo de forno do pão de queijo
3c4f8a0 Corrige quantidade de ovos
a91b2c3 Adiciona canela ao bolo de cenoura
1f0e6d5 Cria o livro de receitas
```
:::

:::note
**Atalho:** `git commit -am "..."` faz `add` e `commit` de uma vez, mas **só para arquivos que o Git já rastreia**. Arquivo novo continua precisando de `git add`.
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git diff` | diretório de trabalho × staging area |
| `git diff --staged` | staging area × último commit (HEAD) |
| `git commit -m "msg"` | commit do que está na staging |
| `git commit -am "msg"` | add + commit, só de arquivos já rastreados |
| `git log --oneline` | um commit por linha: hash curto + mensagem |
| `git log -p / --stat` | com o diff completo / com o resumo por arquivo |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Gravando alterações no repositório](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%c3%a7%c3%b5es-no-Reposit%c3%b3rio)<small>status, add, diff, commit, .gitignore, rm</small>
- [Pro Git · Visualizando o histórico de commits](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Visualizando-o-Hist%c3%b3rico-de-Commits)<small>log e seus filtros</small>
- [Referência · git diff](https://git-scm.com/docs/git-diff/pt_BR)<small>--staged</small>
- [Referência · git commit](https://git-scm.com/docs/git-commit/pt_BR)<small>-m, -a, --amend</small>
- [Referência · git log](https://git-scm.com/docs/git-log/pt_BR)<small>--oneline, --graph, -S, --author, -p, --stat</small>
:::

<p class="eyebrow">Desafio · 6 min</p>

## O desafio

:::steps
1. No editor, acrescente canela aos ingredientes de `bolo-de-cenoura.md`. Confira a mudança no terminal.

   ```console
   $ git diff
   ```

2. Adicione a mudança à staging area e compare: ela deixa de aparecer em `diff` e passa a aparecer em `diff --staged`.

   ```console
   $ git add bolo-de-cenoura.md
   $ git diff
   $ git diff --staged
   ```

3. Faça o commit com uma mensagem que descreva **o que** mudou:

   ```console
   $ git commit -m "Adiciona canela ao bolo de cenoura"
   ```

4. Faça mais duas edições no bolo, uma de cada vez. Para cada edição, repita os passos 1 a 3 e escreva uma **mensagem diferente**. Confira os três commits novos.

   ```console
   $ git log --oneline
   ```
:::

::::columns
:::card Clique em Verificar
O histórico tem pelo menos quatro commits com mensagens diferentes. A árvore está limpa.
:::
:::card Missão extra
`git log -p` mostra o diff de cada commit; `git log --stat` resume quais arquivos e quantas linhas.
:::
::::
