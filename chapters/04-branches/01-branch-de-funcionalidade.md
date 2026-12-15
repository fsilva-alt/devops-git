---
duration: 5
exercise: "03"
question: "O que aconteceu com a main durante o fast-forward?"
folder: 03-branch-de-funcionalidade
open: [README.md]
graph: true
---

# Branch de funcionalidade

{.lead}
Crie uma branch para as sobremesas. Quando as receitas estiverem prontas, junte o trabalho à `main`.

`git switch -c <branch>` `git branch` `git switch main` `git merge <branch>` `git log --oneline --graph`

:::card Ponto de partida
Dois commits na `main`. Veja com `git log --oneline` e `git branch`.
:::

<p class="eyebrow">Conceito</p>

## Branch é um ponteiro

<div class="gwrap"><div class="cap">main é só um nome que aponta para um commit; HEAD diz em qual branch você está</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 258 148" width="258"><path d="M188,115 L70,115" class="e "/><g class="ref "><line x1="188" y1="98" x2="188" y2="88"/></g><g class="ref head"><line x1="188" y1="98" x2="188" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="ref "><rect x="161" y="62" width="54" height="26"/><text x="188" y="80">main</text></g><g class="ref head"><rect x="161" y="28" width="54" height="26"/><text x="188" y="46">HEAD</text></g></svg></div>

```console
$ cat .git/HEAD
ref: refs/heads/main
$ cat .git/refs/heads/main
2f6c1e9a…   # 41 bytes: um hash e uma quebra de linha
```

:::card Branch, HEAD e commit
- Uma **branch** é um ponteiro para um commit; criar uma exige pouco espaço.
- **HEAD** aponta para a branch em que você está.
- Fazer **commit** move a branch atual para o commit novo. As outras ficam onde estão.
:::

:::note
**Por isso "o arquivo sumiu":** ao trocar de branch, o Git reescreve o diretório de trabalho para a foto daquele commit. Nada foi apagado; está nos commits da outra branch.
:::

<p class="eyebrow">Conceito · quando a main não recebeu novos commits</p>

## Fast-forward

::::columns
:::column
<div class="gwrap"><div class="cap">commits na branch: main fica para trás</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 148" width="494"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M424,115 L306,115" class="e "/><g class="ref "><line x1="188" y1="98" x2="188" y2="88"/></g><g class="ref "><line x1="424" y1="98" x2="424" y2="88"/></g><g class="ref head"><line x1="424" y1="98" x2="424" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c hi"><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c hi"><circle cx="424" cy="115" r="17"/><text x="424" y="120">C4</text></g><g class="ref "><rect x="161" y="62" width="54" height="26"/><text x="188" y="80">main</text></g><g class="ref "><rect x="341" y="62" width="166" height="26"/><text x="424" y="80">feature/sobremesas</text></g><g class="ref head"><rect x="397" y="28" width="54" height="26"/><text x="424" y="46">HEAD</text></g></svg></div>
:::
:::column
<div class="gwrap"><div class="cap">git switch main + git merge feature/sobremesas → o ponteiro só avança</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 182" width="494"><path d="M188,149 L70,149" class="e "/><path d="M306,149 L188,149" class="e "/><path d="M424,149 L306,149" class="e "/><g class="ref "><line x1="424" y1="132" x2="424" y2="122"/></g><g class="ref "><line x1="424" y1="132" x2="424" y2="88"/></g><g class="ref head"><line x1="424" y1="132" x2="424" y2="54"/></g><g class="c "><circle cx="70" cy="149" r="17"/><text x="70" y="154">C1</text></g><g class="c "><circle cx="188" cy="149" r="17"/><text x="188" y="154">C2</text></g><g class="c hi"><circle cx="306" cy="149" r="17"/><text x="306" y="154">C3</text></g><g class="c hi"><circle cx="424" cy="149" r="17"/><text x="424" y="154">C4</text></g><g class="ref "><rect x="341" y="96" width="166" height="26"/><text x="424" y="114">feature/sobremesas</text></g><g class="ref "><rect x="397" y="62" width="54" height="26"/><text x="424" y="80">main</text></g><g class="ref head"><rect x="397" y="28" width="54" height="26"/><text x="424" y="46">HEAD</text></g></svg></div>
:::
::::

::::columns
:::card Fast-forward
A `main` não recebeu nenhum commit enquanto isso, então a história da branch é uma continuação direta. O Git **só move o ponteiro**: nenhum commit de merge é criado.
:::
:::card Depois do merge
`main` e `feature/sobremesas` apontam para o **mesmo** commit. Uma branch já integrada pode ser apagada; você fará isso no desafio 04.
:::
::::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git branch` | lista as branches; \* marca a atual |
| `git switch -c <nome>` | cria a branch e muda para ela |
| `git switch <nome>` | muda para uma branch existente (antes: git checkout) |
| `git merge <branch>` | integra a branch indicada na atual |
| `git log --oneline --graph --all --decorate` | o desenho com todos os ponteiros |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Branches em poucas palavras](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Branches-em-Poucas-Palavras)<small>branch = ponteiro, HEAD</small>
- [Pro Git · Branching e merging básicos](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Ramifica%c3%a7%c3%a3o-Branching-e-Mesclagem-Merging-B%c3%a1sicas)<small>fast-forward, três vias, conflitos</small>
- [Pro Git · Referências do Git (por dentro)](https://git-scm.com/book/pt-br/v2/Git-Internals-Por-Dentro-do-Git-Refer%c3%aancias-do-Git)<small>.git/refs/heads/main é um arquivo com um hash</small>
- [Referência · git switch](https://git-scm.com/docs/git-switch/pt_BR)<small>-c</small>
- [Referência · git branch](https://git-scm.com/docs/git-branch/pt_BR)<small>-d, -D, -r, --merged</small>
- [Referência · git merge](https://git-scm.com/docs/git-merge/pt_BR)<small>--no-ff, --abort</small>
- [Learn Git Branching (interativo, pt-BR)](https://learngitbranching.js.org/?locale=pt_BR)<small>visualize branches e merges no navegador</small>
:::

<p class="eyebrow">Desafio · 5 min</p>

## O desafio

:::steps
1. Crie a branch de sobremesas e confira se o asterisco aparece ao lado dela.

   ```console
   $ git switch -c feature/sobremesas
   $ git branch
   ```

2. Pressione **Ctrl+N**, digite `sobremesas.md` e confirme com **Enter**. Escreva um título e uma sobremesa. Faça o primeiro commit.

   ```console
   $ git add sobremesas.md
   $ git commit -m "Cria lista de sobremesas"
   ```

   Acrescente mousse à lista e faça o segundo commit.

   ```console
   $ git commit -am "Adiciona mousse à lista"
   ```

3. Volte para a `main` e olhe a pasta. O arquivo "sumiu":

   ```console
   $ git switch main
   $ ls
   ```

4. Faça o merge. Como a `main` não recebeu novos commits, o Git apenas avança o ponteiro (fast-forward):

   ```console
   $ git merge feature/sobremesas
   $ git log --oneline --graph
   $ ls
   ```
:::

::::columns
:::card Clique em Verificar
A `main` recebeu os dois commits da `feature/sobremesas` por fast-forward. Mantenha a branch para a verificação.
:::
:::card Missão extra
```console
$ git log --oneline --all --decorate
```

`main` e `feature/sobremesas` apontam para o mesmo commit.
:::
::::
