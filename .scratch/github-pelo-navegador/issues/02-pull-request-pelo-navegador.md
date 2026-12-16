# 02: Desafio 07: abrir, revisar e aceitar o pull request pelo navegador

**What to build:** No passo 3 do desafio 07, o aluno abre, revisa e aceita o pull request no site do GitHub, não mais com `gh pr create`, `gh pr diff` e `gh pr merge`. Um link no passo abre o formulário do pull request da branch `mais-um-aprendizado` para a `main`, já com o título e a descrição de hoje ("Mais um aprendizado", "Acrescenta uma linha à lista."). O aluno clica em **Create pull request**, confere a mudança na aba **Files changed** e aceita com **Merge pull request** → **Confirm merge**. O passo diz para usar o merge commit, e não **Squash and merge** nem **Rebase and merge**: com eles, a branch local não conta como integrada, o `git branch -d` do passo 5 recusa, e o grafo não mostra os dois caminhos se encontrando. O banner **Compare & pull request**, que o GitHub mostra depois do push, fica como alternativa ao link.

Os três comandos `gh` continuam como dica no bloco recolhido "Prefere o terminal?", no padrão do ticket 01. **Ver solução** segue a mesma ordem. No guia do professor, a linha do 07 deixa de falar em mostrar o diff e passa a falar da aba **Files changed**.

Decisões: o link usa a página de comparação do repositório do aluno, `main...mais-um-aprendizado`, com os parâmetros que o GitHub documenta para criar um pull request: `quick_pull=1`, `title` e `body`. O painel troca SEU-USUARIO e REPO-DO-CURSO pelos valores do aluno. Antes de conectar o GitHub, o link fica com SEU-USUARIO, mas o aluno só chega a esse passo depois de um push, que já exige a conexão; o cartão do GitHub acima dos passos já pede para conectar.

**Blocked by:** 01 (Desafio 06: criar o repositório pelo navegador)

**Status:** resolved

- [x] O passo 3 do 07 tem um link que abre o formulário do pull request de `mais-um-aprendizado` para a `main`, com o título e a descrição preenchidos
- [x] O passo leva o aluno por **Create pull request**, **Files changed** e **Merge pull request** → **Confirm merge**, e explica por que usar o merge commit
- [x] O passo cita o banner **Compare & pull request** como alternativa ao link
- [x] `gh pr create`, `gh pr diff` e `gh pr merge` aparecem só no bloco recolhido "Prefere o terminal?"
- [x] **Ver solução** do 07 mostra o caminho no navegador e, depois, os comandos em "No terminal (opcional)"
- [x] A linha do 07 no guia do professor fala da aba **Files changed**
- [x] **Verificar** continua aprovando o 07 com o pull request aceito pelo navegador

## Comments

Feito em d87e239 (mesclado em 94cee80), com ajustes da revisão em 5d2cd7b e no commit que fecha os tickets. O banner **Compare & pull request** abre o formulário sem o título e a descrição, então o passo diz o que escrever neles. O passo leva da aba **Files changed** de volta à **Conversation**, onde fica o botão de merge, e pede **Create a merge commit** na seta se o botão mostrar outra opção. Testes: 139/139 na extensão e 121/121 nos desafios.
