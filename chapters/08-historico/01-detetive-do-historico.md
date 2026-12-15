---
duration: 6
exercise: "10"
question: "Quando você usaria git blame em vez de git log?"
folder: 10-detetive-do-historico
open: [respostas.txt]
graph: true
---

# Detetive do histórico

{.lead}
Investigue o histórico das receitas para descobrir quem mudou um ingrediente e em qual commit.

`git log --oneline` `git log -- arquivo` `git show <hash>` `git blame` `git log -S"texto"` `git log --author`

:::card Ponto de partida
O repositório tem 12 commits feitos por quatro pessoas: Ana, Bruno, Carla e Diego.
:::

<p class="eyebrow">Conceito · git show</p>

## Ler um commit

```console
$ git show 4e2a9c1
commit 4e2a9c1f0b7d3e6a5c8b9d0e1f2a3b4c5d6e7f8a
Author: Carla Mendes <carla@exemplo.com>
Date:   Tue Mar 12 10:42:00 2024 -0300
>
    Pequenos ajustes
>
diff --git a/bolo-de-cenoura.md b/bolo-de-cenoura.md
@@ -4,1 +4,1 @@
- Preço sugerido: R$ 40,00
+ Preço sugerido: R$ 45,00
```

Observe a autoria (Author), a data (Date), a mensagem e as alterações (diff). A mensagem "Pequenos ajustes" é vaga; neste caso, é preciso ler o diff para entender a mudança.

:::card Cada pergunta tem uma ferramenta
| Comando | Para quê |
| --- | --- |
| `git log --oneline` | visão geral, um commit por linha |
| `git log --oneline -- arquivo.md` | só os commits que tocaram aquele arquivo |
| `git show <hash>` | o que exatamente um commit mudou |
| `git blame arquivo.md` | quem escreveu cada linha, e em qual commit |
| `git log -S"45,00"` | commits que adicionaram ou removeram esse texto |
| `git log --author=Carla` | commits de uma pessoa |
:::

<p class="eyebrow">Referência</p>

## Comandos para consultar

| Comando | Para quê |
| --- | --- |
| `git log --oneline --graph --all --decorate` | o desenho do histórico com branches e ponteiros, que você usa desde o desafio 03 |
| `git log -p` | com o diff de cada commit |
| `git log --stat` | resumo de arquivos e linhas por commit |
| `git log -S"texto"` | "pickaxe": quando esse texto apareceu ou sumiu |
| `git log --since="2 weeks"` | filtros por data; também --until, --grep |
| `git blame -L 4,4 arquivo.md` | blame só de um intervalo de linhas |

:::details Leitura opcional na internet
{.links}
- [Pro Git · Visualizando o histórico de commits](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Visualizando-o-Hist%c3%b3rico-de-Commits)<small>log e seus filtros</small>
- [Pro Git · Pesquisando (grep, log -S)](https://git-scm.com/book/pt-br/v2/Ferramentas-do-Git-Pesquisando-Searching)<small>log -S, log -G, log -L</small>
- [Referência · git log](https://git-scm.com/docs/git-log/pt_BR)<small>--oneline, --graph, -S, --author, -p, --stat</small>
- [Referência · git show](https://git-scm.com/docs/git-show/pt_BR)
- [Referência · git blame](https://git-scm.com/docs/git-blame/pt_BR)
:::

<p class="eyebrow">Desafio · 6 min</p>

## O desafio

{.lead}
Preencha as três linhas que começam com `R:` em `respostas.txt`. Basta salvar o arquivo.

:::steps
1. **Quem alterou o preço do bolo de cenoura?** Procure a linha do preço e anote o nome de quem fez a mudança.

   ```console
   $ git blame bolo-de-cenoura.md
   ```

2. **Em qual commit a receita de pão caseiro entrou no livro?** Copie os sete primeiros caracteres do hash do commit mais antigo da lista.

   ```console
   $ git log --oneline -- pao-caseiro.md
   ```

3. **Quantas porções o bolo passou a render?** No commit “Ajusta porções”, procure a linha que começa com `+` e anote a quantidade.

   ```console
   $ git log -1 -p --grep="Ajusta porções"
   ```
:::

:::card Clique em Verificar
As três linhas `R:` estão preenchidas em `respostas.txt`. Deixe o arquivo sem commit.
:::

:::card Missão extra
```console
$ git log --oneline --graph --all --decorate
$ git log --stat --author=Bruno
```

Qual foi o arquivo mais mexido por Bruno?
:::
