---
duration: 6
exercise: "14"
question: "Por que o primeiro push falhou? Que mudança permitiu o segundo?"
folder: 14-o-colega-invisivel
open: [cardapio.md]
graph: true
colleague: true
---

# O colega invisível

{.lead}
Você e um colega publicam no mesmo repositório. Descubra o que fazer quando ele publica primeiro.

`git remote -v` `git push` `git pull` `colega.sh 14`

:::card Ponto de partida
Você e um colega têm cópias do mesmo repositório. O botão **Simular o colega** envia uma mudança da cópia dele para o remoto.
:::

<p class="eyebrow">Conceito</p>

## O remoto compartilhado

<div class="flow"><div class="node"><b>Seu clone</b><small>diretório de trabalho · <strong>main</strong> · <em>origin/main</em> (referência local ao remoto)</small></div><div class="arr"><span class="a">⇄</span>push ↑ · fetch ↓ · pull ↓</div><div class="node hi"><b>origin</b><small>o remoto · aqui, um repositório <em>bare</em> local; nos desafios 06 e 07, era o GitHub</small></div><div class="arr"><span class="a">⇄</span>push ↑ · pull ↓</div><div class="node"><b>Clone do colega</b><small>simulado por colega.sh</small></div></div>

::::columns
:::card O que origin/main representa
É uma referência local ao *último estado conhecido da main no remoto*, atualizada com `fetch`, `pull` ou `push`. O remoto pode receber novos commits antes que você atualize essa referência.
:::
:::card Enviar, baixar e integrar
`push`
: manda seus commits para o remoto

`fetch`
: baixa o que há de novo, atualiza origin/main, não toca nos seus arquivos

`pull`
: = fetch + merge origin/main na sua branch
:::
:::card ahead / behind
`git status` compara `main` com `origin/main`: "1 commit à frente" = você tem algo a publicar; "1 atrás" = há algo a integrar; os dois = divergiu.
:::
::::

<p class="eyebrow">Conceito · por que o Git recusa</p>

## Push rejeitado

::::columns
:::column
<div class="gwrap"><div class="cap">você e o colega partiram do mesmo C2</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 376 310" width="376"><path d="M188,115 L70,115" class="e "/><path d="M306,115 L188,115" class="e "/><path d="M306,203 C247,203 247,115 188,115" class="e "/><g class="ref "><line x1="306" y1="98" x2="306" y2="88"/></g><g class="ref head"><line x1="306" y1="98" x2="306" y2="54"/></g><g class="ref remote"><line x1="306" y1="220" x2="306" y2="230"/></g><g class="c "><circle cx="70" cy="115" r="17"/><text x="70" y="120">C1</text></g><g class="c "><circle cx="188" cy="115" r="17"/><text x="188" y="120">C2</text></g><g class="c hi"><circle cx="306" cy="115" r="17"/><text x="306" y="120">C3</text></g><g class="c "><circle cx="306" cy="203" r="17"/><text x="306" y="208">C4</text></g><g class="ref "><rect x="279" y="62" width="54" height="26"/><text x="306" y="80">main</text></g><g class="ref head"><rect x="279" y="28" width="54" height="26"/><text x="306" y="46">HEAD</text></g><g class="ref remote"><rect x="251" y="230" width="110" height="26"/><text x="306" y="248">origin/main</text></g><text class="cap" x="306" y="152">seu (cardápio)</text><text class="tag" x="306" y="276">colega (avisos)</text></svg></div>
:::
:::column
<div class="gwrap"><div class="cap">git pull cria o merge M; git push envia C3 e M</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 270" width="494"><path d="M188,149 L70,149" class="e "/><path d="M306,149 L188,149" class="e "/><path d="M306,237 C247,237 247,149 188,149" class="e "/><path d="M424,149 L306,149" class="e hi"/><path d="M424,149 C365,149 365,237 306,237" class="e hi"/><g class="ref "><line x1="424" y1="132" x2="424" y2="122"/></g><g class="ref remote"><line x1="424" y1="132" x2="424" y2="88"/></g><g class="ref head"><line x1="424" y1="132" x2="424" y2="54"/></g><g class="c "><circle cx="70" cy="149" r="17"/><text x="70" y="154">C1</text></g><g class="c "><circle cx="188" cy="149" r="17"/><text x="188" y="154">C2</text></g><g class="c hi"><circle cx="306" cy="149" r="17"/><text x="306" y="154">C3</text></g><g class="c "><circle cx="306" cy="237" r="17"/><text x="306" y="242">C4</text></g><g class="c merge"><circle cx="424" cy="149" r="17"/><text x="424" y="154">M</text></g><g class="ref "><rect x="397" y="96" width="54" height="26"/><text x="424" y="114">main</text></g><g class="ref remote"><rect x="369" y="62" width="110" height="26"/><text x="424" y="80">origin/main</text></g><g class="ref head"><rect x="397" y="28" width="54" height="26"/><text x="424" y="46">HEAD</text></g></svg></div>
:::
::::

:::::columns
::::column
:::card
```console
$ git push
! [rejected]        main -> main (fetch first)
error: failed to push some refs to '…'
hint: Updates were rejected because the remote contains work
hint: that you do not have locally.
```
:::
::::
::::column
:::note O push foi rejeitado para preservar o commit do colega.
O envio normal precisa ser fast-forward no remoto. Como os históricos divergiram, integre com `pull` antes de publicar. Neste desafio, as mudanças estão em arquivos diferentes e não geram conflito.
:::
::::
:::::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git remote -v` | para onde origin aponta |
| `git clone <url>` | copia um repositório e já configura origin |
| `git push` | envia a branch atual para o upstream |
| `git fetch` | baixa novidades; atualiza origin/\*; não mexe nos arquivos |
| `git pull` | fetch + merge |
| `git branch -r` | lista as branches remotas conhecidas |
| `git log origin/main` | o último histórico conhecido da main no remoto |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Trabalhando com repositórios remotos](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Trabalhando-com-Reposit%c3%b3rios-Remotos)<small>remote, fetch, pull, push</small>
- [Pro Git · Branches remotos](https://git-scm.com/book/pt-br/v2/Ramifica%c3%a7%c3%a3o-Branching-no-Git-Branches-Remotos-Remote-Branches)<small>origin/main, tracking, upstream</small>
- [Referência · git remote](https://git-scm.com/docs/git-remote/pt_BR)<small>add, -v, set-url</small>
- [Referência · git fetch](https://git-scm.com/docs/git-fetch/pt_BR)
- [Referência · git pull](https://git-scm.com/docs/git-pull/pt_BR)
- [Referência · git push](https://git-scm.com/docs/git-push/pt_BR)<small>-u / --set-upstream</small>
:::

<p class="eyebrow">Desafio · 6 min</p>

## O desafio

:::steps
1. Acrescente um dia ao `cardapio.md` e faça o commit. O `status` indica que sua branch está 1 commit à frente de origin/main:

   ```console
   $ git commit -am "Adiciona a quinta ao cardápio"
   $ git status
   ```

2. Simule uma edição do colega em `avisos.md`. Aguarde a confirmação antes de publicar o seu commit.

   <button type="button" class="btn" data-act="colleague" id="colleague-btn">Simular o colega</button>

3. Tente publicar seu commit e leia a mensagem de rejeição:

   ```console
   $ git push
   ```

4. Baixe e integre o commit do colega. O Git abre a aba `MERGE_MSG` com a mensagem do merge pronta e espera: clique em **Usar esta mensagem** no aviso. Depois confira o grafo.

   ```console
   $ git pull
   $ git log --oneline --graph
   ```

5. Publique os commits integrados e confira a sincronização:

   ```console
   $ git push
   $ git status          # up to date
   ```
:::

::::columns
:::card Clique em Verificar
O remoto recebeu seu commit e o do colega. A `main` local está sincronizada.
:::
:::card Missão extra
```console
$ git log --oneline origin/main
$ git branch -r
$ git fetch       # nada muda: já sincronizado
```
:::
::::

:::note "Need to specify how to reconcile divergent branches"?
Falta `git config --global pull.rebase false` (o GitCourse já faz isso).
:::
