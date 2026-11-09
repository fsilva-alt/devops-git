---
duration: 6
---

# Caminhos que divergem

{.lead}
Fazer um merge de **três vias**: quando as duas branches receberam commits depois de se separarem, o Git precisa criar um *merge commit* para juntá-las.

`git log --oneline --graph --all` `git merge <branch>` `git branch -d <branch>`

::::columns
:::card Onde
```console
$ cd ~/labs/04-caminhos-que-divergem
```

Você está na `main`. `feature/bebidas` tem dois commits que a `main` não tem; a `main` tem um que a branch não tem.
:::
:::card Ficha
`⏱ tempo`
: 6 min

`módulo`
: Módulo 3 · Branches

`verificação`
: `check.sh 04`
:::
::::

<p class="eyebrow">Conceito</p>

## Merge de três vias

<div class="gwrap"><div class="cap">base comum C2 · duas pontas C3 e C5 · o merge commit M tem dois pais</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 612 310" width="612"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M306,203 C247,203 247,115 188,115" class="e "/><path d="M424,203 L306,203" class="e "/><path d="M542,115 L306,115" class="e hi"/><path d="M542,115 C483,115 483,203 424,203" class="e hi"/><g class="ref "><line x1="542" y1="98" x2="542" y2="88"/></g><g class="ref head"><line x1="542" y1="98" x2="542" y2="54"/></g><g class="ref "><line x1="424" y1="220" x2="424" y2="230"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c "><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c "><circle cx="306" cy="203" r="17"/><text x="306" y="208">C4</text></g><g class="c "><circle cx="424" cy="203" r="17"/><text x="424" y="208">C5</text></g><g class="c merge"><circle cx="542" cy="115" r="17"/><text x="542" y="120">M</text></g><g class="ref "><rect x="515" y="62" width="54" height="26"/><text x="542" y="80">main</text></g><g class="ref head"><rect x="515" y="28" width="54" height="26"/><text x="542" y="46">HEAD</text></g><g class="ref "><rect x="353" y="230" width="142" height="26"/><text x="424" y="248">feature/bebidas</text></g><text class="cap" x="188" y="152">base</text></svg></div>

:::card As três vias
1. a **base**: o último commit comum (C2);
2. a ponta da **sua** branch (C3);
3. a ponta da branch **que chega** (C5).

O Git compara o que cada branch alterou desde a base comum. Mudanças em trechos diferentes podem ser integradas automaticamente; alterações incompatíveis no mesmo trecho geram um conflito (desafio 5).
:::

:::note
**O merge commit** é um commit normal com **dois pais**. A mensagem vem pronta ("Merge branch 'feature/bebidas'"). Quando o editor abrir, salve e feche.
:::

<p class="eyebrow">Conceito · limpeza e --no-ff</p>

## Depois do merge

::::columns
:::column
<div class="gwrap"><div class="cap">fast-forward (desafio 3): linha reta, sem marca de onde a feature existiu</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 114" width="494"><path d="M188,81 L70,81" class="e "/><path d="M306,81 L188,81" class="e "/><path d="M424,81 L306,81" class="e "/><g class="ref "><line x1="424" y1="64" x2="424" y2="54"/></g><g class="c "><circle cx="70" cy="81" r="17"/><text x="70" y="86">C1</text></g><g class="c "><circle cx="188" cy="81" r="17"/><text x="188" y="86">C2</text></g><g class="c "><circle cx="306" cy="81" r="17"/><text x="306" y="86">C3</text></g><g class="c "><circle cx="424" cy="81" r="17"/><text x="424" y="86">C4</text></g><g class="ref "><rect x="397" y="28" width="54" height="26"/><text x="424" y="46">main</text></g></svg></div>
:::
:::column
<div class="gwrap"><div class="cap">git merge --no-ff: força um merge commit e preserva a forma</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 612 202" width="612"><path d="M188,81 L70,81" class="e "/><path d="M306,169 C247,169 247,81 188,81" class="e "/><path d="M424,169 L306,169" class="e "/><path d="M542,81 L188,81" class="e "/><path d="M542,81 C483,81 483,169 424,169" class="e hi"/><g class="ref "><line x1="542" y1="64" x2="542" y2="54"/></g><g class="c "><circle cx="70" cy="81" r="17"/><text x="70" y="86">C1</text></g><g class="c "><circle cx="188" cy="81" r="17"/><text x="188" y="86">C2</text></g><g class="c "><circle cx="306" cy="169" r="17"/><text x="306" y="174">C3</text></g><g class="c "><circle cx="424" cy="169" r="17"/><text x="424" y="174">C4</text></g><g class="c merge"><circle cx="542" cy="81" r="17"/><text x="542" y="86">M</text></g><g class="ref "><rect x="515" y="28" width="54" height="26"/><text x="542" y="46">main</text></g></svg></div>
:::
::::

::::columns
:::card git branch -d
Após o merge, apagar a branch remove o **ponteiro**; os commits continuam alcançáveis pela `main`. O `-d` só aceita branches já integradas. Se o Git recusar, confira quais commits faltam integrar; `-D` força a exclusão mesmo nesse caso.
:::
:::card Por que alguns times usam --no-ff
O gráfico mostra onde cada funcionalidade começou e terminou, e um `revert` do merge commit desfaz a funcionalidade inteira de uma vez (você verá o `revert` no desafio 12).
:::
::::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git merge <branch>` | fast-forward se possível; senão, merge commit de três vias |
| `git merge --no-ff <branch>` | sempre cria merge commit |
| `git branch -d <branch>` | apaga branch já integrada |
| `git branch -D <branch>` | apaga mesmo sem integrar (perde commits) |
| `git branch --merged` | quais branches já estão na atual |
| `git log --oneline --graph --all` | o desenho |

:::card Documentação
{.links}
- [Pro Git · Branching e merging básicos](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Ramifica%c3%a7%c3%a3o-Branching-e-Mesclagem-Merging-B%c3%a1sicas)<small>fast-forward, três vias, conflitos</small>
- [Pro Git · Gerenciamento de branches](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Gerenciamento-de-Branches)<small>branch -d, --merged</small>
- [Referência · git merge](https://git-scm.com/docs/git-merge/pt_BR)<small>--no-ff, --abort</small>
- [Referência · git branch](https://git-scm.com/docs/git-branch/pt_BR)<small>-d, -D, -r, --merged</small>
- [Learn Git Branching (interativo, pt-BR)](https://learngitbranching.js.org/?locale=pt_BR)<small>visualize branches e merges no navegador</small>
:::

<p class="eyebrow">Tarefa · 6 min</p>

## O desafio

:::steps
1. Veja a bifurcação:

   ```console
   $ git log --oneline --graph --all
   ```

2. Faça o merge. O Git abre o editor com a mensagem sugerida para o commit de merge. **Salve e feche** para concluir:

   ```console
   $ git merge feature/bebidas
   ```

3. O merge commit tem dois pais:

   ```console
   $ git log --oneline --graph --all
   ```

4. Apague a branch agora que seus commits foram integrados à `main`:

   ```console
   $ git branch -d feature/bebidas
   $ git branch
   ```
:::

:::card Verificação
```console
$ check.sh 04
```

Aprova com merge commit presente e branch removida.
:::

:::note Terminal "travado" depois do merge?
Está esperando o editor. Procure a aba `COMMIT_EDITMSG` no VS Code, salve e feche.
:::

:::card Missão extra
`reset.sh 03` e refaça o desafio 3 com `git merge --no-ff feature/sobremesas`. Compare os gráficos.
:::
