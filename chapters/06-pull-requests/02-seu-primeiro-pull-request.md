---
duration: 7
exercise: "07"
id: 07-pull-request
question: "Por que foi preciso atualizar a main local depois de aceitar a proposta?"
folder: 06-primeiro-push
open: [aprendizados.md]
github: true
requiresInternet: true
graph: true
---

# Seu primeiro pull request

{.lead}
Acrescente uma linha à lista do 06. Antes de aceitar a mudança, confira exatamente o que vai entrar na `main`.

::::columns
:::card Quem propõe
Cria uma branch, faz o commit e publica a branch. A `main` continua como estava.
:::
:::card Quem revisa
Compara a branch com a `main`. Pode pedir ajustes ou aceitar a proposta e integrar a mudança.
:::
::::

<p class="eyebrow">Conceito</p>

## O que é um pull request?

Um **pull request (PR)** é um pedido para integrar mudanças de uma branch em outra. No GitHub, é também onde a equipe conversa sobre o código.

Você vai abrir um PR no seu repositório do GitHub, conferir o que mudou e fazer o merge. Numa equipe, outra pessoa costuma revisar a proposta.

:::note Como ler a comparação
As linhas com **+** entram no arquivo. As linhas com **−** saem. Antes de aceitar, confira o arquivo, a mudança e a branch de destino.
:::

<p class="eyebrow">Comandos</p>

## Por que fazer pull depois do merge?

O merge atualiza a `main` do remoto. Sua cópia ainda está no commit anterior.

```console
$ git switch main
$ git pull
$ git branch -d mais-um-aprendizado
```

O **pull** traz e integra os commits. Depois disso, você pode apagar a branch local com **-d**. Os commits já fazem parte da `main`.

<p class="eyebrow">Desafio · 7 min</p>

## O desafio

::::steps
1. Continue na pasta do **06**. Crie uma branch para a mudança.

   ```console
   $ git switch -c mais-um-aprendizado
   ```

2. Acrescente uma quarta linha a `aprendizados.md`. Salve e publique a mudança na nova branch.

   ```console
   $ git add aprendizados.md
   $ git commit -m "Acrescenta mais um aprendizado"
   $ git push -u origin mais-um-aprendizado
   ```

3. Abra [o formulário do pull request](https://github.com/SEU-USUARIO/REPO-DO-CURSO/compare/main...mais-um-aprendizado?quick_pull=1&title=Mais+um+aprendizado&body=Acrescenta+uma+linha+%C3%A0+lista.) da `mais-um-aprendizado` para a `main`. O título e a descrição já vêm preenchidos. Outro caminho é o botão **Compare & pull request**, que a página do seu repositório mostra logo depois do push. Ele abre o formulário sem esse título e essa descrição: escreva `Mais um aprendizado` no título e `Acrescenta uma linha à lista.` na descrição. Clique em **Create pull request**. Se já abriu, pule esta parte.

   Na aba **Files changed**, confira a linha que entra em `aprendizados.md`. Se estiver tudo certo, volte à aba **Conversation**, onde fica o botão de merge, e aceite a proposta com um commit de merge, a opção **Create a merge commit**. Se o botão de merge mostrar **Squash and merge** ou **Rebase and merge**, troque na seta ao lado para **Create a merge commit**: com as outras opções, a branch local não conta como integrada, o `git branch -d` do passo 5 recusa e o grafo não mostra os dois caminhos se encontrando. Com o botão em **Merge pull request**, clique nele e depois em **Confirm merge**.

   :::details Prefere o terminal?
   O `gh` do curso já usa a sua conexão com o GitHub. Estes comandos abrem o mesmo pull request, mostram a diferença e fazem o merge.

   ```console
   $ gh pr create --base main --head mais-um-aprendizado --title "Mais um aprendizado" --body "Acrescenta uma linha à lista."
   $ gh pr diff mais-um-aprendizado
   $ gh pr merge mais-um-aprendizado --merge
   ```
   :::

4. Volte à `main` e traga a mudança. Veja onde os dois caminhos se encontram no histórico.

   ```console
   $ git switch main
   $ git pull
   $ git log --oneline --graph -5
   ```

5. Apague a branch local que já foi integrada.

   ```console
   $ git branch -d mais-um-aprendizado
   ```
::::

:::card Clique em Verificar
A `main` local já contém a mudança aceita no remoto. A branch de trabalho saiu da lista de branches locais.
:::
