# 01: Desafio 06: criar o repositório pelo navegador

**What to build:** No passo 3 do desafio 06, o aluno cria o repositório no site do GitHub, não mais com `gh repo create`. Um link no passo abre a página de novo repositório já com o nome do repositório do curso e a opção **Private**. O passo diz para deixar o repositório vazio (sem README, .gitignore nem licença, senão o primeiro `git push` é recusado) e clicar em **Create repository**. Depois, como hoje, o aluno cadastra o `origin` e confere o endereço com `git remote -v`.

O comando `gh repo create` continua disponível como dica, num bloco recolhido "Prefere o terminal?" dentro do mesmo passo. O bloco avisa que o `gh` do curso já usa a conexão com o GitHub. **Ver solução** mostra primeiro o caminho no navegador e depois o comando, em "No terminal (opcional)".

Este ticket fixa o padrão que os desafios 07 e 16 seguem: o caminho no navegador como principal, os botões do GitHub com o nome em inglês que aparece na tela, em negrito, e o `gh` num bloco recolhido dentro do passo (o Markdown do curso aninha contêineres com mais dois-pontos no de fora).

Decisões: o link usa os parâmetros que o GitHub documenta para a página de novo repositório: `owner=@me`, `name` com o repositório do curso e `visibility=private`. O painel já troca REPO-DO-CURSO pelo nome do repositório do aluno, inclusive em links. Não há parâmetro para o README, por isso o passo pede para deixá-lo desmarcado.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] O passo 3 do 06 tem um link que abre o novo repositório do GitHub com o nome do repositório do curso e **Private** já preenchidos
- [ ] O passo diz para deixar o repositório vazio (sem README, .gitignore nem licença) e clicar em **Create repository**
- [ ] `gh repo create` aparece só no bloco recolhido "Prefere o terminal?", que diz que o `gh` do curso usa a conexão com o GitHub
- [ ] **Ver solução** do 06 mostra o caminho no navegador e, depois, o comando em "No terminal (opcional)"
- [ ] O teste da extensão que esperava `gh repo create` no passo do 06 passa a conferir o link
- [ ] **Verificar** continua aprovando o 06 com o repositório criado pelo navegador
