---
duration: 5
---

# Publique no GitHub

{.lead}
Fazer o primeiro push para um repositório criado na **sua conta** do GitHub.

`git remote add origin <url>` `git remote -v` `git push -u origin main`

::::columns
:::card Onde
```console
$ cd ~/labs/06-publique-no-github
```

Um repositório local com o livro de receitas e um README, mas **sem remoto**. Ele só existe neste Codespace.
:::
:::card Ficha
`⏱ tempo`
: 5 min

`módulo`
: Módulo 5 · Pull requests

`verificação`
: `check.sh 06`
:::
::::

<p class="eyebrow">Conceito · local e remoto</p>

## Local e remoto

<div class="flow"><div class="node"><b>Repositório local</b><small>no Codespace · commits, branches e merges acontecem aqui</small></div><div class="arr"><span class="a">⇄</span>push ↑ · pull ↓</div><div class="node hi"><b>Repositório remoto</b><small>no GitHub · a cópia que você compartilha com outras pessoas</small></div></div>

::::columns
:::card O que é um remoto
Uma cópia do repositório hospedada em outro lugar, como o GitHub. Até aqui, seus commits, branches e merges ficaram só no Codespace.
:::
:::card Enviar e trazer
`push`
: envia os commits da sua branch para o remoto

`pull`
: traz os commits novos do remoto e os integra à sua branch
:::
:::card origin/main
Depois do primeiro push, o `git log` mostra também `origin/main`: uma referência local ao último estado conhecido da `main` no remoto.
:::
::::

:::note
**Sincronizar com uma equipe** (`fetch`, push rejeitado, conflito com um colega) fica para os desafios 14 e 15. Aqui, só você publica no remoto.
:::

<p class="eyebrow">Conceito · remote add e upstream</p>

## Ligar o local a um remoto

<div class="flow"><div class="node"><b>Codespace</b><small>~/labs/06-… · main · sem remoto</small></div><div class="arr"><span class="a">→</span>git remote add origin &lt;url&gt;</div><div class="node"><b>origin = URL</b><small>só um apelido para o endereço</small></div><div class="arr"><span class="a">→</span>git push -u origin main</div><div class="node hi"><b>github.com/<wbr>você/<wbr>livro-de-receitas</b><small>main · agora com upstream</small></div></div>

::::columns
:::card O -u (--set-upstream)
Associa a `main` local à `main` do `origin`. Depois disso, você pode usar `git push` e `git pull` sem informar remoto e branch, e `git status` passa a dizer se sua branch está à frente ou atrás do remoto. Essa configuração é feita uma vez por branch.
:::
:::card O nome origin
O `git clone`, que copia um repositório remoto para a sua máquina, usa "origin" por padrão, mas você pode escolher outro nome. Consulte a URL com `git remote -v`; se precisar corrigi-la, use `git remote set-url origin <url-certa>`.
:::
:::card HTTPS no Codespace
A autenticação é feita pelo próprio Codespace: se o VS Code pedir para autorizar acesso ao GitHub, aceite. Fora dele, seria um token ou chave SSH.
:::
::::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `git remote add <nome> <url>` | registra um remoto |
| `git remote -v` | lista remotos e URLs |
| `git remote set-url origin <url>` | corrige a URL |
| `git push -u origin main` | publica e define o upstream |
| `git branch -vv` | mostra o upstream de cada branch |

:::card Documentação
{.links}
- [GitHub Docs · Criar um novo repositório](https://docs.github.com/pt/repositories/creating-and-managing-repositories/creating-a-new-repository)
- [GitHub Docs · Adicionar código local ao GitHub](https://docs.github.com/pt/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)<small>remote add + push -u</small>
- [Pro Git · Trabalhando com repositórios remotos](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Trabalhando-com-Reposit%c3%b3rios-Remotos)<small>remote, fetch, pull, push</small>
- [Referência · git remote](https://git-scm.com/docs/git-remote/pt_BR)<small>add, -v, set-url</small>
- [Referência · git push](https://git-scm.com/docs/git-push/pt_BR)<small>-u / --set-upstream</small>
:::

<p class="eyebrow">Tarefa · 5 min</p>

## O desafio

:::steps
1. Crie `aprendizados.md` com **três** coisas que você aprendeu hoje e faça o commit:

   ```console
   $ git add aprendizados.md
   $ git commit -m "Adiciona meus aprendizados do curso"
   ```

2. No GitHub, clique em **+ → New repository** e use o nome `livro-de-receitas`. O repositório precisa estar vazio: **não** marque README, .gitignore ou licença. Clique em **Create repository**.

3. Copie a URL e ligue o remoto:

   ```console
   $ git remote add origin https://github.com/<seu-usuario>/livro-de-receitas.git
   $ git remote -v
   ```

4. Publique (aceite a autorização, se o VS Code pedir):

   ```console
   $ git push -u origin main
   ```

5. Atualize a página no navegador e confira as receitas, `aprendizados.md` e o commit. Depois consulte o estado local:

   ```console
   $ git status          # up to date with origin/main
   ```
:::

::::columns
:::card Verificação
```console
$ check.sh 06
```

Aprova com HEAD = origin/main e upstream definido.
:::
:::card Se der errado
| Sintoma | Solução |
| --- | --- |
| `403 / pede senha` | aceitar a autorização do GitHub no VS Code; conferir `git remote -v` (repositório da própria conta). Alternativa: Source Control → Publish to GitHub |
| `criado com README` | push rejeitado: `git pull --allow-unrelated-histories origin main` e depois `git push -u origin main`, ou criar outro repositório vazio |
:::
::::
