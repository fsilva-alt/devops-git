---
duration: 5
---

# Commit cirúrgico

{.lead}
Usar a staging area para separar mudanças sem relação entre si em **commits diferentes**. Commits pequenos e coesos são mais fáceis de ler, revisar e desfazer.

`git add <arquivo>` `git add -p` `git log --oneline --stat`

::::columns
:::card Onde
```console
$ cd ~/labs/08-commit-cirurgico
```

Dois arquivos modificados, ainda não adicionados: uma correção no bolo e um ingrediente novo no brigadeiro. Confira com `git status` e `git diff`.
:::
:::card Ficha
`⏱ tempo`
: 5 min

`módulo`
: Módulo 6 · Staging seletivo

`verificação`
: `check.sh 08`
:::
::::

<p class="eyebrow">Conceito</p>

## A staging area é um filtro

<div class="flow"><div class="node"><b>Diretório de trabalho</b><small>bolo ✎   brigadeiro ✎</small></div><div class="arr"><span class="a">→</span>git add bolo</div><div class="node hi"><b>Staging</b><small>só o bolo</small></div><div class="arr"><span class="a">→</span>git commit</div><div class="node"><b>Commit A</b><small>"Corrige instrução do bolo"</small></div></div>

<div class="flow"><div class="node"><b>Diretório de trabalho</b><small>brigadeiro ✎ (ainda lá)</small></div><div class="arr"><span class="a">→</span>git add brigadeiro</div><div class="node hi"><b>Staging</b><small>só o brigadeiro</small></div><div class="arr"><span class="a">→</span>git commit</div><div class="node"><b>Commit B</b><small>"Adiciona sal ao brigadeiro"</small></div></div>

::::columns
:::card Por que separar as mudanças
- a mensagem descreve uma mudança específica;
- num pull request, é mais simples revisar 10 linhas do que 400;
- `git revert` desfaz apenas a mudança daquele commit (desafio 12);
- `git blame` e `log -S` ajudam a localizar a mudança no histórico (desafio 10).
:::
:::card E quando as duas mudanças estão no mesmo arquivo?
`git add -p` mostra cada trecho (*hunk*) e pergunta um por um: `y` inclui, `n` deixa de fora, `s` divide o trecho, `q` sai. A staging passa a ter **parte** do arquivo.
:::
::::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git add <arquivo>` | só aquele arquivo vai para a staging |
| `git add -p [arquivo]` | pergunta trecho por trecho: y / n / s (dividir) / q (sair) / ? (ajuda) |
| `git log --oneline --stat` | cada commit com a lista de arquivos tocados |
| `git diff --staged` | confirme o que vai entrar antes de commitar |

:::card Documentação
{.links}
- [Pro Git · Área de stage interativa](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-%c3%81rea-de-Stage-Interativa)<small>add -p, hunks</small>
- [Pro Git · Gravando alterações no repositório](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%c3%a7%c3%b5es-no-Reposit%c3%b3rio)<small>status, add, diff, commit, .gitignore, rm</small>
- [Referência · git add](https://git-scm.com/docs/git-add/pt_BR)<small>inclui -p / --patch</small>
- [Referência · git log](https://git-scm.com/docs/git-log/pt_BR)<small>--oneline, --graph, -S, --author, -p, --stat</small>
:::

<p class="eyebrow">Tarefa · 5 min</p>

## O desafio

{.lead}
Faça um commit para **cada arquivo**, adicionando à staging area apenas o arquivo que deve entrar naquele commit:

```console
$ git add bolo-de-cenoura.md
$ git commit -m "Corrige instrução de mistura do bolo"

$ git add brigadeiro.md
$ git commit -m "Adiciona pitada de sal ao brigadeiro"
```

:::card Confira os arquivos alterados em cada commit
```console
$ git log --oneline --stat
e5f6a7b Adiciona pitada de sal ao brigadeiro
 brigadeiro.md | 1 +
c3d4e5f Corrige instrução de mistura do bolo
 bolo-de-cenoura.md | 2 +-
```
:::

:::::columns
:::card Verificação
```console
$ check.sh 08
```
:::
::::card Missão extra · add -p
:::steps
1. Edite `pao-de-queijo.md` em dois lugares **distantes**: o título no topo e um passo no final.

2. ```console
   $ git add -p pao-de-queijo.md
   ```

   Responda `y` ao primeiro trecho e `n` ao segundo.

3. Faça o commit do primeiro trecho. Depois use `git add` para adicionar o segundo trecho e faça outro commit.
:::

A verificação reconhece a missão extra quando `pao-de-queijo.md` aparece em dois commits.
::::
:::::
