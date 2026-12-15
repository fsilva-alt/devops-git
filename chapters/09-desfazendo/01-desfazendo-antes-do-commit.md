---
duration: 5
exercise: "11"
question: "Qual comando preservou o conteúdo no disco e qual descartou a edição?"
folder: 11-desfazendo-antes-do-commit
open: [bolo-de-cenoura.md]
graph: true
---

# Desfazendo antes do commit

{.lead}
Descarte uma edição feita por engano e tire um arquivo da lista do próximo commit sem apagar seu conteúdo.

`git restore <arquivo>` `git restore --staged <arquivo>`

:::card Ponto de partida
Há duas alterações feitas por engano: `bolo-de-cenoura.md` foi sobrescrito com três linhas de "ops" no diretório de trabalho, e `notas-pessoais.md`, com a senha do Wi-Fi, foi adicionado à staging area.
:::

<p class="eyebrow">Conceito · restore</p>

## Descartar uma mudança ou tirá-la da staging

<div class="flow"><div class="node hi"><b>Diretório de trabalho</b><small>os arquivos que você edita</small></div><div class="arr back"><span class="a">←</span>git restore --staged</div><div class="node hi"><b>Staging area</b><small>o que entra no próximo commit</small></div><div class="arr back"><span class="a">←</span>git restore</div><div class="node "><b>Repositório</b><small>.git · o histórico</small></div></div>

::::columns
:::card git restore --staged arquivo
Tira o arquivo da staging area. O conteúdo no diretório de trabalho **não muda**: ele volta a ser só "modificado" (ou *untracked*, se era novo). Nada se perde.
:::
:::card git restore arquivo
Descarta a mudança no diretório de trabalho e traz de volta a versão da staging (ou do último commit, se a staging está vazia). **Perde o que você editou.**
:::
::::

:::warning restore descarta as alterações sem pedir confirmação.
Antes de usar, confira o `git diff` e confirme que quer descartar essas mudanças. Alterações nunca commitadas não estão registradas no histórico para recuperação.
:::

Na internet você vai encontrar as formas antigas: `git checkout -- arquivo` e `git reset HEAD arquivo`. Fazem o mesmo; `restore` existe desde 2019 para separar essas duas ideias.

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git restore <arquivo>` | descarta a mudança no diretório de trabalho |
| `git restore --staged <arquivo>` | tira da staging; mantém a edição no disco |
| `git restore --staged --worktree <arquivo>` | os dois de uma vez |
| `git restore --source=<hash> <arquivo>` | traz a versão de um commit específico |
| `git restore .` | descarta tudo (cuidado) |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Desfazendo coisas](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Desfazendo-Coisas)<small>amend, unstage, descartar mudanças</small>
- [Referência · git restore](https://git-scm.com/docs/git-restore/pt_BR)<small>--staged, --source</small>
- [Referência · git status](https://git-scm.com/docs/git-status/pt_BR)
:::

<p class="eyebrow">Desafio · 5 min</p>

## O desafio

:::steps
1. Confira as duas alterações feitas por engano:

   ```console
   $ git status
   $ git diff
   ```

2. Descarte a mudança no bolo, trazendo de volta a versão do último commit:

   ```console
   $ git restore bolo-de-cenoura.md
   $ cat bolo-de-cenoura.md
   ```

3. Tire as notas da staging, sem apagar o arquivo do disco. Ele continua na pasta, agora como *untracked*:

   ```console
   $ git restore --staged notas-pessoais.md
   $ git status
   ```

4. **Não faça commit.** O desafio termina com a árvore igual ao último commit, mais o arquivo de notas não rastreado.
:::

:::card Clique em Verificar
A staging está vazia. O bolo voltou ao original e as notas continuam na pasta.
:::

:::note Leia as sugestões do `git status`.
A saída indica os comandos para descartar uma alteração ou retirá-la da staging area ("use git restore…").
:::

:::card Missão extra
Adicione `notas-pessoais.md` a um `.gitignore` para que nunca mais apareça como não rastreado.
:::
