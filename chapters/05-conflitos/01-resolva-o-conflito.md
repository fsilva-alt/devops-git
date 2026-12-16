---
duration: 7
exercise: "05"
question: "Quem decidiu qual preço ficou na receita? Como você explicaria essa escolha?"
folder: 05-resolva-o-conflito
open: [bolo-de-cenoura.md]
graph: true
---

# Resolva o conflito

{.lead}
Duas pessoas mudaram o preço do mesmo bolo. Escolha o preço final e conclua o merge.

`git merge <branch>` `git status` `git add` `git commit` `git merge --abort`

:::card Ponto de partida
Você está na `main`. A `main` e a branch `ajuste-preco` mudaram **a mesma linha** de `bolo-de-cenoura.md` (o preço), cada uma para um valor diferente.
:::

<p class="eyebrow">Conceito</p>

## Por que acontece

<div class="gwrap"><div class="cap">os dois lados mudaram a mesma linha desde a base: o Git não tem como escolher</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 310" width="494"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M306,203 C247,203 247,115 188,115" class="e "/><path d="M424,115 L306,115" class="e dim"/><path d="M424,115 C365,115 365,203 306,203" class="e dim"/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="ref "><line x1="306" y1="220" x2="306" y2="230"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c bad"><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c bad"><circle cx="306" cy="203" r="17"/><text x="306" y="208">C4</text></g><g class="c ghost"><circle cx="424" cy="115" r="17"/><text x="424" y="120">?</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><g class="ref "><rect x="247" y="230" width="118" height="26"/><text x="306" y="248">ajuste-preco</text></g><text class="cap" x="188" y="152">R$ 40,00</text><text class="tag" x="306" y="152">R$ 42,00</text><text class="tag" x="306" y="276">R$ 48,00</text></svg></div>

::::columns
:::card Quando as alterações entram em conflito
No merge de três vias, se só um lado mudou uma linha, o Git usa essa versão. Se os dois fizeram alterações incompatíveis na mesma linha ou em linhas vizinhas, você precisa decidir como integrá-las.
:::
:::card O estado "MERGING"
```console
$ git merge ajuste-preco
Auto-merging bolo-de-cenoura.md
CONFLICT (content): Merge conflict in bolo-de-cenoura.md
Automatic merge failed; fix conflicts and then commit the result.
$ git status
You have unmerged paths.
  both modified:   bolo-de-cenoura.md
```
:::
::::

<p class="eyebrow">Conceito · o que o arquivo mostra</p>

## Anatomia dos marcadores

```text
Rende: 8 porções
<<<<<<< HEAD
Preço sugerido: R$ 42,00
=======
Preço sugerido: R$ 48,00
>>>>>>> ajuste-preco

## Ingredientes
```

| Marcador | Significado |
| --- | --- |
| `<<<<<<< HEAD` | daqui até ======= : a versão da **sua** branch (a main) |
| `=======` | a divisória |
| `>>>>>>> ajuste-preco` | de ======= até aqui: a versão que está **chegando** |

::::columns
:::card Edite o trecho em conflito
Você pode escolher uma versão, combinar as duas ou escrever outro conteúdo. Remova todos os marcadores. Neste desafio, mantenha uma única linha com o preço final; depois, use `git add` para marcar a resolução e `git commit` para concluir o merge.
:::
:::card No VS Code
Os botões acima do bloco permitem escolher *Accept Current* (HEAD), *Accept Incoming* (a outra branch) ou *Accept Both*. Você também pode editar o trecho manualmente.
:::
::::

:::warning
**Para cancelar o merge**, use `git merge --abort`. Neste desafio, o comando restaura o estado anterior à tentativa de merge.
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git merge <branch>` | tenta integrar; para em CONFLICT se preciso |
| `git status` | lista "both modified": os arquivos a resolver |
| `git diff` | durante o merge, mostra só os trechos em conflito |
| `git add <arquivo>` | marca o arquivo como resolvido |
| `git commit` | conclui o merge (mensagem já preenchida) |
| `git merge --abort` | desiste e volta ao estado anterior |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Branching e merging básicos](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Ramifica%c3%a7%c3%a3o-Branching-e-Mesclagem-Merging-B%c3%a1sicas)<small>fast-forward, três vias, conflitos</small>
- [GitHub Docs · Resolver conflito na linha de comando](https://docs.github.com/pt/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line)
- [Referência · git merge](https://git-scm.com/docs/git-merge/pt_BR)<small>--no-ff, --abort</small>
:::

<p class="eyebrow">Desafio · 7 min</p>

## O desafio

:::steps
1. Veja a bifurcação e o que difere:

   ```console
   $ git log --oneline --graph --all
   $ git diff main ajuste-preco
   ```

2. Tente o merge. O Git avisa do conflito e para:

   ```console
   $ git merge ajuste-preco
   $ git status
   ```

3. Abra `bolo-de-cenoura.md` e **escolha o preço final**. No trecho em conflito, deixe uma única linha de preço e remova os marcadores.

4. Marque o arquivo como resolvido e conclua o merge. O Git abre uma aba com a mensagem do merge pronta e espera: clique em **Usar esta mensagem** no aviso.

   ```console
   $ git add bolo-de-cenoura.md
   $ git commit
   ```

5. Localize o commit de merge no grafo e veja se ficou alguma mudança pendente.

   ```console
   $ git log --oneline --graph
   $ git status
   ```
:::

::::columns
:::card Clique em Verificar
O merge terminou com uma única linha de preço e sem marcadores de conflito.
:::
:::card Missão extra · cancelar o merge
Se quiser repetir o desafio, clique em **Recomeçar**. Depois de `git merge ajuste-preco`, use `git merge --abort` e confira o `git status`. Resolva o conflito de novo e clique em **Verificar**.
:::
