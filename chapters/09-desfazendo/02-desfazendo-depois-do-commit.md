---
duration: 6
exercise: "12"
question: "Por que o commit com o erro ainda aparece depois de git revert?"
folder: 12-desfazendo-depois-do-commit
open: [brigadeiro.md]
graph: true
---

# Desfazendo depois do commit

{.lead}
Corrija uma mensagem de commit e desfaça uma mudança antiga na receita do brigadeiro.

`git commit --amend -m` `git revert <hash>` `git show HEAD`

:::card Ponto de partida
O **último** commit tem "pudin" em vez de "pudim" na mensagem. Um commit **antigo**, "Ajusta ingredientes do brigadeiro", trocou a manteiga por sal, e outros commits vieram depois.
:::

<p class="eyebrow">Conceito · reescrever o último commit</p>

## Corrigir o último commit com --amend

::::columns
:::column
<div class="gwrap"><div class="cap">antes</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 376 178" width="376"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c "><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><text class="cap" x="306" y="152">"…pudin"</text></svg></div>
:::
:::column
<div class="gwrap"><div class="cap">depois de git commit --amend</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 376 266" width="376"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M306,203 C247,203 247,115 188,115" class="e dim"/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c ghost"><circle cx="306" cy="203" r="17"/><text x="306" y="208">C3</text></g><g class="c hi"><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3'</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><text class="cap" x="306" y="152">"…pudim"</text><text class="cap" x="306" y="240">ninguém aponta mais</text></svg></div>
:::
::::

:::::columns
::::column
:::card O que acontece
`--amend` pega a staging (vazia ou não) e a nova mensagem e cria **outro commit** no lugar do último. O hash muda, e o commit antigo fica órfão.
:::
::::
::::column
:::warning Use --amend só em commits ainda não compartilhados.
Se alguém já baixou o C3, a substituição cria dois históricos diferentes e dificulta a sincronização. Nesta aula, siga a regra: *nunca reescreva o que já foi para o remoto*.
:::
::::
::::column
:::card Usos comuns
- corrigir a mensagem: `--amend -m "…"`
- esqueceu um arquivo: `git add x` + `--amend --no-edit`
:::
::::
:::::

<p class="eyebrow">Conceito · desfazer sem apagar</p>

## Desfazer uma mudança com revert

<div class="gwrap"><div class="cap">git revert C2  →  cria C5, o inverso de C2</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 612 178" width="612"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M424,115 L306,115" class="e "/><path d="M542,115 L424,115" class="e "/><g class="ref "><line x1="542" y1="98" x2="542" y2="88"/></g><g class="ref head"><line x1="542" y1="98" x2="542" y2="54"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c "><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c "><circle cx="424" cy="115" r="17"/><text x="424" y="120">C4</text></g><g class="c hi"><circle cx="542" cy="115" r="17"/><text x="542" y="120">C5</text></g><g class="ref "><rect x="515" y="62" width="54" height="26"/><text x="542" y="80">main</text></g><g class="ref head"><rect x="515" y="28" width="54" height="26"/><text x="542" y="46">HEAD</text></g><text class="cap" x="188" y="152">manteiga → sal</text><text class="cap" x="542" y="152">sal → manteiga</text></svg></div>

{.lead}
O commit que você quer desfazer **continua** no histórico. O revert acrescenta outro commit com a alteração inversa, preservando os commits existentes. Por isso, pode ser usado mesmo depois do push.

:::card amend × revert
`--amend`
: reescreve o último commit · hash muda · só antes de compartilhar

`revert <hash>`
: cria um commit com a alteração inversa · preserva o histórico compartilhado

`reset`
: move ponteiros e pode remover commits do histórico da branch; não será abordado nesta aula
:::

:::note
O Git abre a mensagem sugerida para o revert numa aba e espera. Clique em **Usar esta mensagem** no aviso para aceitá-la.
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git commit --amend -m "msg"` | troca a mensagem do último commit (e inclui o que estiver na staging) |
| `git commit --amend --no-edit` | inclui a staging no último commit sem mexer na mensagem |
| `git revert <hash>` | commit novo com o inverso do commit indicado |
| `git revert --abort` | desiste de um revert com conflito |
| `git show HEAD` | o último commit em detalhe |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Desfazendo coisas](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Desfazendo-Coisas)<small>amend, unstage, descartar mudanças</small>
- [Pro Git · Reescrevendo o histórico](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-Reescrevendo-o-Hist%c3%b3rico)<small>por que amend é reescrita</small>
- [Referência · git commit](https://git-scm.com/docs/git-commit/pt_BR)<small>-m, -a, --amend</small>
- [Referência · git revert](https://git-scm.com/docs/git-revert/pt_BR)
:::

<p class="eyebrow">Desafio · 6 min</p>

## O desafio

:::steps
1. Corrija a mensagem **antes de fazer o revert**, enquanto esse ainda é o último commit. Observe que o hash muda:

   ```console
   $ git commit --amend -m "Adiciona receita de pudim"
   $ git log --oneline
   ```

2. Localize “Ajusta ingredientes do brigadeiro” na lista. Anote o hash no início da linha. Cole o comando no terminal, substitua `HASH` pelo valor que encontrou e pressione **Enter**. O Git abre a mensagem do revert e espera: clique em **Usar esta mensagem** no aviso.

   ```console
   $ git revert HASH
   ```

3. Confira: o brigadeiro voltou a ter manteiga, o commit do sal continua lá, e há um commit novo desfazendo-o.

   ```console
   $ grep manteiga brigadeiro.md
   $ git log --oneline
   ```
:::

:::card Clique em Verificar
O histórico mostra “pudim” e um novo commit de revert. O brigadeiro voltou a levar manteiga.
:::

:::warning Faça o amend primeiro.
Se fizer o revert antes, o amend alterará a mensagem dele, e o erro "pudin" permanecerá. Nesse caso, clique em **Recomeçar**.
:::

:::card Missão extra
Confira as alterações do revert com `git show HEAD`. Depois use `git revert HEAD` para desfazer o próprio revert e repita `git revert HEAD` para voltar ao resultado anterior. A cada vez, clique em **Usar esta mensagem**.
:::
