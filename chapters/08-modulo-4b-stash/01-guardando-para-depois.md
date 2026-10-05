---
duration: 5
---

# Guardando para depois

{.lead}
Interromper um trabalho pela metade para atender um pedido urgente em outra branch, e depois retomar de onde parou.

`git stash` `git stash list` `git stash pop` `git stash -u`

::::columns
:::card Onde
```console
$ cd ~/labs/10-guardando-para-depois
```

Você está em `feature/sopas`, editando `sopas.md`, mas precisa corrigir a receita do bolo na `main`: a temperatura está em **1800 graus**. Tente `git switch main` e observe por que o Git recusa a troca.
:::
:::card Ficha
`⏱ tempo`
: 5 min · <span class="badge amber">pode ficar para depois da aula</span>

`módulo`
: Módulo 4b · Stash

`verificação`
: `check.sh 10`
:::
::::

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

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git stash` | guarda mudanças rastreadas e limpa a árvore |
| `git stash -u` | inclui arquivos novos (untracked) |
| `git stash push -m "msg"` | com descrição |
| `git stash list` | lista as entradas do stash; stash@\{0\} é a mais recente |
| `git stash pop [stash@{n}]` | reaplica as mudanças e remove a entrada se não houver conflitos |
| `git stash apply [stash@{n}]` | reaplica as mudanças e mantém a entrada |
| `git stash drop / clear` | descarta um / todos |

:::card Documentação
{.links}
- [Pro Git · Fazendo stash e limpando](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-Fazendo-Stash-e-Limpando)<small>stash push/pop/apply/list</small>
- [Referência · git stash](https://git-scm.com/docs/git-stash/pt_BR)
:::

<p class="eyebrow">Tarefa · 5 min · pode ficar para depois da aula</p>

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

   edite: 1800 -\> 180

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
:::card Verificação
```console
$ check.sh 10
```
:::
:::card Missão extra
```console
$ git stash push -m "descrição"
$ git stash list
$ git stash pop stash@{1}
```
:::
::::

:::warning ⏱ Pode ficar para depois da aula.
Se houver atraso, passe ao bloco de conflitos.
:::
