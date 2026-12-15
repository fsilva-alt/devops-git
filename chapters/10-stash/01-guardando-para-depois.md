---
duration: 5
exercise: "13"
question: "Onde ficaram as mudanças da sopa enquanto você corrigia o bolo?"
optional: true
folder: 13-guardando-para-depois
open: [sopas.md]
graph: true
---

# Guardando para depois

{.lead}
Guarde o rascunho da sopa, corrija a temperatura do forno na `main` e volte ao rascunho.

`git stash` `git stash list` `git stash pop` `git stash -u`

:::card Ponto de partida
Você está em `feature/sopas`, editando `sopas.md`, mas precisa corrigir a receita do bolo na `main`: a temperatura está em **1800 graus**. Tente `git switch main` e observe por que o Git recusa a troca.
:::

<p class="eyebrow">Conceito · stash</p>

## Guardar o trabalho com stash

<div class="flow"><div class="node"><b>feature/sopas</b><small>sopas.md pela metade</small></div><div class="arr"><span class="a">→</span>git stash</div><div class="node hi"><b>stash@{0}</b><small>mudanças guardadas; árvore limpa</small></div><div class="arr"><span class="a">→</span>git switch main · corrige · commit</div><div class="node"><b>main</b><small>180 graus ✓</small></div><div class="arr"><span class="a">→</span>git switch feature/sopas · git stash pop</div><div class="node"><b>feature/sopas</b><small>sopas.md de volta</small></div></div>

::::columns
:::card Por que a troca de branch foi recusada
Ao trocar de branch, o Git atualiza os arquivos do diretório de trabalho. Neste caso, isso sobrescreveria sua edição em `sopas.md`, por isso a troca foi interrompida.
:::
:::card pop × apply
`stash pop` reaplica as mudanças e, se não houver conflitos, remove a entrada do stash. `stash apply` reaplica e mantém a entrada, o que permite usar as mesmas mudanças em outra branch.
:::
:::card Arquivos novos
Por padrão o stash não guarda *untracked*. Use `git stash -u` para incluí-los.
:::
::::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git stash` | guarda mudanças rastreadas e limpa a árvore |
| `git stash -u` | inclui arquivos novos (untracked) |
| `git stash push -m "msg"` | com descrição |
| `git stash list` | lista as entradas do stash; stash@\{0\} é a mais recente |
| `git stash pop [stash@{n}]` | reaplica as mudanças e remove a entrada se não houver conflitos |
| `git stash apply [stash@{n}]` | reaplica as mudanças e mantém a entrada |
| `git stash drop / clear` | descarta um / todos |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Fazendo stash e limpando](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-Fazendo-Stash-e-Limpando)<small>stash push/pop/apply/list</small>
- [Referência · git stash](https://git-scm.com/docs/git-stash/pt_BR)
:::

<p class="eyebrow">Desafio · 5 min · pode ficar para depois da aula</p>

## O desafio

:::steps
1. Guarde o trabalho em andamento:

   ```console
   $ git stash
   $ git status        # árvore limpa
   $ git stash list    # um item
   ```

2. Vá para a `main`, corrija a temperatura de 1800 para 180 em `bolo-de-cenoura.md` e faça o commit:

   ```console
   $ git switch main
   ```

   Abra `bolo-de-cenoura.md` em **Arquivos**. Troque `1800` por `180`.

   ```console
   $ git commit -am "Corrige temperatura do forno do bolo"
   ```

3. Volte para `feature/sopas`, recupere a edição e confira o resultado:

   ```console
   $ git switch feature/sopas
   $ git stash pop
   $ git diff          # as batatas voltaram
   $ git stash list    # gaveta vazia
   ```
:::

::::columns
:::card Clique em Verificar
A `main` tem a correção. Na `feature/sopas`, a edição voltou e o stash está vazio.
:::
:::card Missão extra
```console
$ git stash push -m "descrição"
$ git stash list
$ git stash show -p stash@{0}
$ git stash pop stash@{0}
```
:::
::::
