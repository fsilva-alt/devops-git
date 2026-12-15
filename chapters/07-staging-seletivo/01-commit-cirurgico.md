---
duration: 5
exercise: "08"
question: "Se você precisasse desfazer só a mudança no bolo, qual seria a vantagem dos dois commits?"
folder: 08-commit-cirurgico
open: [bolo-de-cenoura.md, brigadeiro.md]
graph: true
---

# Commit cirúrgico

{.lead}
O bolo e o brigadeiro mudaram por motivos diferentes. Registre cada mudança em um commit separado.

`git add <arquivo>` `git add -p` `git log --oneline --stat`

:::card Ponto de partida
Dois arquivos modificados, ainda não adicionados: uma correção no bolo e um ingrediente novo no brigadeiro. Confira com `git status` e `git diff`.
:::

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

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git add <arquivo>` | só aquele arquivo vai para a staging |
| `git add -p [arquivo]` | pergunta trecho por trecho: y / n / s (dividir) / q (sair) / ? (ajuda) |
| `git log --oneline --stat` | cada commit com a lista de arquivos tocados |
| `git diff --staged` | confirme o que vai entrar antes de commitar |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Área de stage interativa](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-%c3%81rea-de-Stage-Interativa)<small>add -p, hunks</small>
- [Pro Git · Gravando alterações no repositório](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%c3%a7%c3%b5es-no-Reposit%c3%b3rio)<small>status, add, diff, commit, .gitignore, rm</small>
- [Referência · git add](https://git-scm.com/docs/git-add/pt_BR)<small>inclui -p / --patch</small>
- [Referência · git log](https://git-scm.com/docs/git-log/pt_BR)<small>--oneline, --graph, -S, --author, -p, --stat</small>
:::

<p class="eyebrow">Desafio · 5 min</p>

## O desafio

:::steps
1. As duas receitas já têm mudanças. Confira quais são.

   ```console
   $ git diff
   ```

2. Registre só a correção do bolo.

   ```console
   $ git add bolo-de-cenoura.md
   $ git commit -m "Corrige instrução de mistura do bolo"
   ```

3. Agora registre a mudança no brigadeiro. Confira se cada commit altera uma única receita.

   ```console
   $ git add brigadeiro.md
   $ git commit -m "Adiciona pitada de sal ao brigadeiro"
   $ git log --oneline --stat -2
   ```
:::

:::::columns
:::card Clique em Verificar
Cada um dos dois commits altera uma única receita.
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
