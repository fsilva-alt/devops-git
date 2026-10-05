---
duration: 5
---

# Ignorando o que não importa

{.lead}
Dizer ao Git quais arquivos **nunca** devem entrar no repositório: logs, resultados de build e segredos.

`.gitignore` `git check-ignore -v` `git rm --cached`

::::columns
:::card Onde
```console
$ cd ~/labs/04-ignorando-o-que-nao-importa
```

`git status` lista arquivos não rastreados: `debug.log`, `erros.log`, `build/livro.html` e um `.env` com uma chave secreta.
:::
:::card Ficha
`⏱ tempo`
: 5 min · <span class="badge amber">pode ficar para depois da aula</span>

`módulo`
: Módulo 2b · Staging seletivo

`verificação`
: `check.sh 04`
:::
::::

<p class="eyebrow">Conceito</p>

## O que não se versiona

<div class="flow"><div class="node"><b>Diretório de trabalho</b><small>receitas · *.log · build/ · .env</small></div><div class="arr"><span class="a">→</span>filtro<br><strong>.gitignore</strong></div><div class="node hi"><b>Staging</b><small>só as receitas (e o próprio .gitignore)</small></div><div class="arr"><span class="a">→</span>git commit</div><div class="node"><b>Repositório</b><small>limpo</small></div></div>

:::::columns
::::column
:::card
| Padrão | Significado |
| --- | --- |
| `*.log` | qualquer arquivo terminado em .log, em qualquer pasta |
| `build/` | a pasta build inteira (a barra final diz "pasta") |
| `.env` | esse arquivo exato |
| `!importante.log` | exceção: volta a rastrear |
| `# comentário` | linhas com # são ignoradas |
:::
::::
::::column
:::card Arquivos a manter fora do repositório
- **arquivos gerados**, como logs, build e cache, podem ser recriados e acrescentam alterações desnecessárias ao diff;
- **dependências**, como `node_modules/` e `venv/`, ocupam espaço e podem ser reinstaladas;
- **segredos**, como `.env`, chaves e senhas, devem ser considerados expostos se forem publicados no GitHub.
:::

:::warning O .gitignore só vale para arquivos ainda não rastreados.
Se o arquivo já entrou em algum commit, o padrão não o tira de lá: use `git rm --cached`.
:::
::::
:::::

<p class="eyebrow">Referência</p>

## Comandos & documentação

| Comando | Para quê |
| --- | --- |
| `.gitignore` | arquivo de texto na raiz (ou em subpastas), um padrão por linha; versionado |
| `git check-ignore -v <arquivos>` | qual linha de qual .gitignore está ignorando cada um |
| `git rm --cached <arquivo>` | tira da staging/repositório mas mantém no disco |
| `git ls-files` | lista o que o Git rastreia |
| `git status --ignored` | mostra também os ignorados |

:::card Documentação
{.links}
- [Referência · gitignore](https://git-scm.com/docs/gitignore/pt_BR)<small>sintaxe dos padrões</small>
- [GitHub Docs · Ignorando arquivos](https://docs.github.com/pt/get-started/git-basics/ignoring-files)
- [github/gitignore · modelos por linguagem](https://github.com/github/gitignore)<small>Node, Python, Java…</small>
- [Referência · git check-ignore](https://git-scm.com/docs/git-check-ignore/pt_BR)
- [Referência · git rm](https://git-scm.com/docs/git-rm/pt_BR)<small>--cached</small>
:::

<p class="eyebrow">Tarefa · 5 min · pode ficar para depois da aula</p>

## O desafio

:::steps
1. Crie `.gitignore` na raiz, um padrão por linha:

   ```text
   *.log
   build/
   .env
   ```

2. `git status`: os arquivos sumiram da lista; só o `.gitignore` aparece.

3. Confirme **qual regra** ignora cada arquivo:

   ```console
   $ git check-ignore -v debug.log build/livro.html .env
   .gitignore:1:*.log    debug.log
   .gitignore:2:build/   build/livro.html
   .gitignore:3:.env     .env
   ```

4. O `.gitignore` faz parte do projeto: ele **é** versionado.

   ```console
   $ git add .gitignore
   $ git commit -m "Ignora logs, build e segredos"
   ```
:::

::::columns
:::card Verificação
```console
$ check.sh 04
```
:::
:::card Missão extra · rm --cached
`antigo.log` continua em `git ls-files` mesmo com `*.log` no ignore, porque já era rastreado. Para parar de rastrear **sem apagar do disco**:

```console
$ git rm --cached antigo.log
$ git commit -m "Para de rastrear antigo.log"
$ ls antigo.log     # continua aqui
```
:::
::::

:::warning ⏱ Pode ficar para depois da aula.
Se houver 5 min de atraso ao fim do módulo 2b, deixe este desafio como tarefa de casa.
:::
