---
duration: 7
---

# Seu primeiro pull request

{.lead}
Percorrer o fluxo que a maioria das equipes usa: **branch → push → pull request → merge na web → pull local**.

`git switch -c` `git push -u origin <branch>` `Compare & pull request` `Merge pull request` `git pull` `git branch -d`

::::columns
:::card Onde
```console
$ cd ~/labs/14-publique-no-github
```

A mesma pasta do desafio 14, já ligada ao seu repositório no GitHub.
:::
:::card Ficha
`⏱ tempo`
: 7 min · <span class="badge amber">pode ficar para depois da aula</span>

`módulo`
: Módulo 7 · Fluxo no GitHub

`verificação`
: `check.sh 15`
:::
::::

<p class="eyebrow">Conceito · pull request</p>

## O fluxo

<div class="flow"><div class="node"><b>1 · branch</b><small>git switch -c mais-um-aprendizado · commit</small></div><div class="arr"><span class="a">→</span></div><div class="node"><b>2 · push -u</b><small>a branch vai para o GitHub</small></div><div class="arr"><span class="a">→</span></div><div class="node hi"><b>3 · pull request</b><small>revisão: diff, comentários e testes</small></div><div class="arr"><span class="a">→</span></div><div class="node"><b>4 · merge na web</b><small>o GitHub faz o merge na main dele</small></div><div class="arr"><span class="a">→</span></div><div class="node"><b>5 · pull</b><small>sua main local recebe o merge</small></div></div>

<div class="gwrap"><div class="cap">o merge foi feito no GitHub; o pull atualiza sua main local</div><svg class="graph" role="img" aria-label="Grafo de commits" viewBox="0 0 494 246" width="494"><path d="M188,81 L70,81" class="e "/><path d="M306,169 C247,169 247,81 188,81" class="e "/><path d="M424,81 L188,81" class="e "/><path d="M424,81 C365,81 365,169 306,169" class="e hi"/><g class="ref "><line x1="188" y1="64" x2="188" y2="54"/></g><g class="ref remote"><line x1="424" y1="64" x2="424" y2="54"/></g><g class="ref "><line x1="306" y1="186" x2="306" y2="196"/></g><g class="c "><circle cx="70" cy="81" r="17"/><text x="70" y="86">C1</text></g><g class="c "><circle cx="188" cy="81" r="17"/><text x="188" y="86">C2</text></g><g class="c hi"><circle cx="306" cy="169" r="17"/><text x="306" y="174">C3</text></g><g class="c merge"><circle cx="424" cy="81" r="17"/><text x="424" y="86">M</text></g><g class="ref "><rect x="129" y="28" width="118" height="26"/><text x="188" y="46">main (local)</text></g><g class="ref remote"><rect x="369" y="28" width="110" height="26"/><text x="424" y="46">origin/main</text></g><g class="ref "><rect x="219" y="196" width="174" height="26"/><text x="306" y="214">mais-um-aprendizado</text></g></svg></div>

:::card Por que não commitar direto na main?
No pull request, você pode **revisar e discutir** a mudança antes de integrá-la, com comentários linha a linha e resultados de testes automáticos. Essa revisão também pode ser feita quando você trabalha sozinho.
:::

:::note O pull request é um recurso do GitHub.
O Git fornece as branches e o merge; a página do PR reúne a proposta de mudança e a revisão.
:::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git push -u origin <branch>` | publica a branch e define upstream |
| `git switch main && git pull` | traz o merge feito na web |
| `git branch -d <branch>` | apaga a branch local já integrada |
| `git push origin --delete <branch>` | apaga a branch remota (ou o botão do GitHub) |
| `git fetch --prune` | esquece branches remotas já apagadas |

:::card Documentação
{.links}
- [GitHub Docs · Sobre pull requests](https://docs.github.com/pt/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests)
- [GitHub Docs · Criar um pull request](https://docs.github.com/pt/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request)
- [GitHub Docs · Comentar num pull request](https://docs.github.com/pt/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/commenting-on-a-pull-request)<small>code review</small>
- [Pro Git · GitHub: contribuindo para um projeto](https://git-scm.com/book/pt-br/v2/GitHub-Contribuindo-para-um-Projeto)<small>fork, branch, pull request</small>
- [Repositório do curso](https://github.com/fsilva-alt/devops-git)<small>enunciados, gabarito, guia do professor</small>
:::

<p class="eyebrow">Tarefa · 7 min · pode ficar para depois da aula</p>

## O desafio

:::steps
1. Crie uma branch, acrescente um quarto aprendizado em `aprendizados.md` e faça o commit:

   ```console
   $ git switch -c mais-um-aprendizado
   ```

   edite o arquivo

   ```console
   $ git commit -am "Adiciona um quarto aprendizado"
   ```

2. Publique a branch (o `-u` liga a local à remota):

   ```console
   $ git push -u origin mais-um-aprendizado
   ```

3. Abra o link do PR exibido no terminal ou clique em **Compare & pull request** no GitHub. Escreva um título e clique em **Create pull request**. Na página do PR, clique em **Merge pull request** e depois em **Confirm merge**.

4. O merge aconteceu no GitHub. Sincronize a `main` local:

   ```console
   $ git switch main
   $ git pull
   $ git log --oneline --graph -5
   ```

5. Apague a cópia local da branch (o GitHub oferece um botão para a remota):

   ```console
   $ git branch -d mais-um-aprendizado
   ```
:::

::::columns
:::card Verificação
```console
$ check.sh 15
```

Aprova com a `main` sincronizada e a branch apagada.
:::
:::card Missão extra · revisão de código
Abra um segundo PR e, antes do merge, deixe um comentário numa linha do diff, na aba **Files changed**.
:::
::::

:::warning ⏱ Pode ficar para depois da aula.
Se houver atraso, deixe este desafio como tarefa de casa. Ao concluir, rode `check.sh 14` e `check.sh 15`, depois pare ou exclua o Codespace.
:::
