---
duration: 5
exercise: "06"
id: 06-primeiro-push
question: "O que o -u deixou configurado para o próximo push?"
folder: 06-primeiro-push
open: [README.md]
github: true
requiresInternet: true
graph: false
---

# Seu primeiro push

{.lead}
Publique três coisas que você aprendeu até aqui. O destino é um repositório privado na sua conta do GitHub.

::::columns
:::card Sua pasta
Você edita os arquivos, prepara as mudanças e faz os commits.
:::
:::card Seu repositório no GitHub
Você cria um repositório vazio, confere o endereço e envia os commits com `git push`.
:::
::::

<p class="eyebrow">Conceito</p>

## Onde fica o remoto?

Um **remoto** é outro repositório com o qual você troca commits. Pode ficar em um servidor como o GitHub, em um computador da rede ou em outra pasta.

:::note Por que usar o nome origin?
É o apelido que o Git costuma dar ao repositório de origem. Como você começou com uma pasta local, vai cadastrar esse nome agora. O nome aponta para um endereço.
:::

Use o endereço HTTPS da conta que aparece no curso. Se a sessão estiver ativa, o Git usa essa conexão para enviar e buscar commits.

<p class="eyebrow">Comandos</p>

## Do commit ao push

```console
$ git remote add origin https://github.com/SEU-USUARIO/REPO-DO-CURSO.git
$ git remote -v
$ git push -u origin main
```

**remote add** dá um nome ao destino. **remote -v** mostra de onde o Git busca e para onde envia os commits.

**push** envia os commits da sua branch. Com **-u**, a `main` local passa a acompanhar `origin/main`. Da próxima vez, basta `git push`.

<p class="eyebrow">Desafio · 5 min</p>

## O desafio

:::steps
1. Pressione **Ctrl+N** e crie `aprendizados.md`. Escreva três coisas que você aprendeu sobre Git, uma por linha. Salve com **Ctrl+S**.

2. Registre a lista no histórico.

   ```console
   $ git add aprendizados.md
   $ git commit -m "Registra três aprendizados"
   ```

3. Crie um repositório privado na sua conta do GitHub. Se já criou, pule o primeiro comando. Se `origin` já existe, confira o endereço com `git remote -v`.

   ```console
   $ gh repo create SEU-USUARIO/REPO-DO-CURSO --private
   $ git remote add origin https://github.com/SEU-USUARIO/REPO-DO-CURSO.git
   $ git remote -v
   ```

4. Confira se o endereço é o da sua conta. Publique a `main`. Confira se o Git diz que ela está em dia com `origin/main`.

   ```console
   $ git push -u origin main
   $ git status
   ```
:::

:::card Clique em Verificar
O arquivo chegou ao remoto e as duas versões da `main` estão em dia. O desafio 07 continua aqui.
:::
