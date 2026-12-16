---
duration: 15
exercise: "16"
id: 16-pizzaria
question: "Onde você publicou a branch? Quem pode aceitar a receita no projeto original?"
folder: 16-pizzaria
github: true
requiresInternet: true
graph: false
---

# Contribua com um fork

{.lead}
A turma tem um livro de pizzas. Você vai propor uma receita nova sem alterar a versão que os colegas usam.

::::columns
:::card Projeto da turma
É o original. Já tem uma receita de muçarela. Quem mantém o projeto decide o que entra na `main`.
:::
:::card Seu fork
É uma cópia do projeto em que você pode publicar suas próprias branches. Essa cópia fica na sua conta do GitHub.
:::
::::

<p class="eyebrow">Conceito</p>

## Qual é a diferença entre fork e clone?

**Criar um fork** dá a você uma cópia independente do projeto. No GitHub, essa cópia fica na sua conta. Depois do fork, confira se o endereço começa com seu nome de usuário.

**Clonar** traz o histórico do fork para a pasta onde você vai trabalhar.

:::note Por que ter duas cópias?
Você pode publicar no seu fork mesmo sem permissão de escrita no projeto original. Quando a receita estiver pronta, abra uma proposta para a turma.
:::

<p class="eyebrow">Comandos</p>

## Para onde vai cada mudança?

| Nome | Aponta para | O que você faz |
| --- | --- | --- |
| `origin` | Seu fork | Publica sua branch com `push` |
| `upstream` | Projeto da turma | Busca novidades com `fetch` |

O **clone** cadastra o `origin`. Você cadastra o `upstream` e confere os dois endereços com `git remote -v`.

O destino da proposta é a `main` da turma. O envio deixa a receita disponível para revisão e preserva a versão atual do livro.

<p class="eyebrow">Desafio · 15 min</p>

## O desafio

::::steps
1. Abra [o projeto da turma no GitHub](https://github.com/fsilva-alt/receitas-de-pizza). Clique em **Fork**, escolha sua conta e clique em **Create fork**. Mantenha o nome `receitas-de-pizza`. Se já tem esse fork, use o mesmo.

2. Clone o fork. O ponto no fim indica a pasta atual. Se `mucarela.md` já aparece em **Arquivos**, pule para o próximo passo.

   ```console
   $ git clone https://github.com/SEU-USUARIO/receitas-de-pizza.git .
   ```

3. Cadastre o projeto original como `upstream`. Busque as branches e confira os dois endereços.

   ```console
   $ git remote add upstream https://github.com/fsilva-alt/receitas-de-pizza.git
   $ git fetch upstream
   $ git remote -v
   ```

4. Crie uma branch. Se já publicou essa branch em outra tentativa, use `git switch minha-pizza` para continuar. Em **Arquivos**, abra `mucarela.md` para ver como a turma organiza as receitas.

   ```console
   $ git switch -c minha-pizza
   ```

5. Use **Ctrl+N** para criar `pizza.md`. Escreva o nome da pizza, os ingredientes e o modo de preparo. Salve e confira a receita.

   ```console
   $ git add pizza.md
   $ git diff --staged
   ```

6. Seu fork é público. Confira o conteúdo e o e-mail do commit antes de publicar a branch.

   ```console
   $ git commit -m "Adiciona minha receita de pizza"
   $ git push -u origin minha-pizza
   ```

7. Confira a receita.

   ```console
   $ git diff upstream/main...HEAD -- pizza.md
   ```

   Abra [o formulário do pull request](https://github.com/fsilva-alt/receitas-de-pizza/compare/main...SEU-USUARIO:minha-pizza?quick_pull=1&title=Minha+receita+de+pizza&body=Receita+da+aula+de+Git.). Ele propõe a `minha-pizza` do seu fork para a `main` da turma, com o título e a descrição preenchidos. Outro caminho é o banner **Compare & pull request**, no seu fork. Ele abre o formulário sem esse título e essa descrição: escreva `Minha receita de pizza` no título e `Receita da aula de Git.` na descrição. Clique em **Create pull request** para abrir um pull request **público** no projeto da turma. Se o pull request já estiver aberto, um novo push atualiza a proposta.

   :::details Prefere o terminal?
   O `gh` do curso já usa a sua conexão com o GitHub. Este comando abre o mesmo pull request.

   ```console
   $ gh pr create --repo fsilva-alt/receitas-de-pizza --base main --head SEU-USUARIO:minha-pizza --title "Minha receita de pizza" --body "Receita da aula de Git."
   ```
   :::
::::

:::card Clique em Verificar
A proposta contém o último commit do seu fork. Mostre a mudança ao professor. O desafio termina antes da aprovação.
:::
