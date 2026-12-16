---
duration: 7
exercise: "15"
question: "Qual comando permitiu examinar o trabalho do colega antes de integrar?"
optional: true
folder: 15-conflito-com-o-colega
open: [bolo-de-cenoura.md]
graph: true
colleague: true
---

# Conflito com o colega

{.lead}
Você e o colega editaram o mesmo preço. Compare as versões e combine as mudanças antes de publicar.

`git fetch` `git log main..origin/main` `git diff main origin/main` `git pull` `git push`

:::card Ponto de partida
Clone de outro repositório bare com as três receitas. Você e o colega vão mexer na **mesma linha**.
:::

<p class="eyebrow">Conceito · fetch e ranges</p>

## Olhar antes de integrar

<div class="gwrap"><div class="cap">depois do fetch: main e origin/main divergiram (1 à frente, 1 atrás)</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 376 310" width="376"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M306,203 C247,203 247,115 188,115" class="e "/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="ref remote"><line x1="306" y1="220" x2="306" y2="230"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c hi"><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c bad"><circle cx="306" cy="203" r="17"/><text x="306" y="208">C4</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><g class="ref remote"><rect x="251" y="230" width="110" height="26"/><text x="306" y="248">origin/main</text></g><text class="cap" x="306" y="152">origin/main..main</text><text class="tag" x="306" y="276">main..origin/main</text></svg></div>

:::card A sintaxe A..B
`A..B` = "commits alcançáveis a partir de B que **não** são alcançáveis a partir de A". Ou seja: o que B tem e A não tem.

| Comando | Para quê |
| --- | --- |
| `git log main..origin/main` | o que o colega fez que eu ainda não tenho |
| `git log origin/main..main` | o que eu tenho e o remoto não |
| `git diff main origin/main` | o que muda nos arquivos entre os dois |
:::

:::card fetch permite consultar antes de integrar
O comando baixa os objetos e atualiza `origin/main`, mantendo seus arquivos e sua `main` intactos. Assim, você pode examinar as mudanças antes de decidir como integrá-las.
:::

:::note Você também pode usar pull diretamente.
Neste desafio, porém, use `fetch` e `log main..origin/main` para ler as mudanças do colega antes de iniciar a integração.
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git fetch` | baixa e atualiza origin/\*; nunca altera seus arquivos |
| `git log A..B` | commits em B que não estão em A |
| `git diff A B` | diferença entre dois commits/branches |
| `git status` | ahead / behind / diverged em relação ao upstream |
| `git pull` | fetch + merge (pode dar conflito) |
| `git push` | publica, se for fast-forward no remoto |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Seleção de revisão](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-Sele%c3%a7%c3%a3o-de-Revis%c3%a3o)<small>ranges: A..B, HEAD\~, hashes</small>
- [Referência · gitrevisions](https://git-scm.com/docs/gitrevisions/pt_BR)<small>A..B, HEAD\~1, origin/main</small>
- [Pro Git · Branches remotos](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Branches-Remotos-Remote-Branches)<small>origin/main, tracking, upstream</small>
- [Referência · git fetch](https://git-scm.com/docs/git-fetch/pt_BR)
- [GitHub Docs · Resolver conflito na linha de comando](https://docs.github.com/pt/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line)
:::

<p class="eyebrow">Desafio · 7 min · pode ficar para depois da aula</p>

## O desafio

:::steps
1. Mude o preço do bolo para **R$ 50,00** em `bolo-de-cenoura.md` e faça o commit:

   ```console
   $ git commit -am "Atualiza preço do bolo para R$ 50,00"
   ```

2. Simule uma edição do colega na mesma linha. Ele vai publicar outro preço. Aguarde a confirmação.

   <button type="button" class="btn" data-act="colleague" id="colleague-btn">Simular o colega</button>

3. Baixe as mudanças e examine o histórico e o diff antes de integrar:

   ```console
   $ git fetch
   $ git status                          # 1 à frente, 1 atrás
   $ git log --oneline main..origin/main # o que o colega fez
   $ git diff main origin/main           # o que muda
   ```

4. Execute o pull. Resolva o conflito como no desafio 05: mantenha uma linha de preço no trecho em conflito, remova os marcadores e conclua o merge.

   ```console
   $ git pull
   ```

   Edite `bolo-de-cenoura.md` antes de executar os próximos comandos. O `git commit` abre uma aba com a mensagem do merge pronta e espera: clique em **Usar esta mensagem** no aviso.

   ```console
   $ git add bolo-de-cenoura.md
   $ git commit
   ```

5. Publique a versão reconciliada:

   ```console
   $ git push
   ```
:::

::::columns
:::card Clique em Verificar
O remoto recebeu o merge sem marcadores de conflito.
:::
:::card Missão extra
Explique ao colega a escolha do preço final e mostre no grafo como os dois históricos se juntaram.
:::
::::
