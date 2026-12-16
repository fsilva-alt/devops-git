# 03: Desafio 16: abrir o pull request para o projeto da turma pelo navegador

**What to build:** No passo 7 do desafio 16, depois de conferir a receita com `git diff`, o aluno abre o pull request no site do GitHub, não mais com `gh pr create`. Um link no passo abre o formulário do pull request da branch `minha-pizza` do fork do aluno para a `main` do projeto da turma, já com o título e a descrição de hoje ("Minha receita de pizza", "Receita da aula de Git."). O aluno clica em **Create pull request**. O aviso de que o pull request é **público** continua no passo, e também a observação de que, com o pull request aberto, um novo push atualiza a proposta. O banner **Compare & pull request** do fork fica como alternativa ao link.

O comando `gh pr create` continua como dica no bloco recolhido "Prefere o terminal?", no padrão do ticket 01. **Ver solução** segue a mesma ordem.

Decisões: o link usa a página de comparação do projeto da turma, `main...SEU-USUARIO:minha-pizza`, a forma que o GitHub documenta para um pull request vindo de um fork, com `quick_pull=1`, `title` e `body`. O painel troca SEU-USUARIO pela conta do aluno.

**Blocked by:** 01 (Desafio 06: criar o repositório pelo navegador)

**Status:** resolved

- [x] O passo 7 do 16 tem um link que abre o formulário do pull request do fork (`minha-pizza`) para a `main` do projeto da turma, com o título e a descrição preenchidos
- [x] O passo leva o aluno até **Create pull request** e mantém o aviso de que o pull request é público
- [x] O passo cita o banner **Compare & pull request** como alternativa ao link
- [x] `gh pr create` aparece só no bloco recolhido "Prefere o terminal?"
- [x] **Ver solução** do 16 mostra o caminho no navegador e, depois, o comando em "No terminal (opcional)"
- [x] **Verificar** continua aprovando o 16 com o pull request aberto pelo navegador

## Comments

Feito em a420f85, com ajustes da revisão em 5d2cd7b. O link usa `compare/main...SEU-USUARIO:minha-pizza` do projeto da turma, com `quick_pull=1`, título e descrição. Pelo banner **Compare & pull request**, o formulário vem sem título e descrição, e o passo diz o que escrever. Testes: 139/139 na extensão e 121/121 nos desafios.
