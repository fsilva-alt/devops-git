# 01: Partes identificadas pelo tema, sem número

**What to build:** O aluno vê um único número em todo o curso: o do desafio. As partes passam a ser identificadas só pelo tema ("Branches", "Conflitos"), sem "Módulo N", na lista de módulos, nos slides e nos documentos. Hoje "Módulo 3 · Branches" contém os desafios 03 e 04, e o desafio 05 está no "Módulo 4"; quando o professor diz "vamos para o módulo 4", o aluno clica no cartão 04. As pastas de conteúdo também deixam de carregar o número do módulo, para que conteúdo novo não traga essa numeração de volta.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Os títulos das partes não têm "Módulo N": a lista de módulos, o cabeçalho dos slides e a dica do cabeçalho da parte mostram só o tema
- [x] As pastas das partes seguem o padrão `NN-<tema>` (o prefixo só ordena), sem "modulo-N"; a ordem dos módulos e dos desafios não muda
- [x] A ementa e o guia do professor citam desafios pelo número (00 a 16), sem "Módulo N" e sem "Desafio 1" no lugar de "01"
- [x] A ementa coloca o desafio 00 na Abertura, como no curso
- [x] O README não diz mais que o número do desafio difere do "número do módulo"; todos os links para capítulos no README e em docs/ apontam para as pastas novas
- [x] Os testes da extensão e dos desafios passam (`build.ps1 -Stage -Test`)

## Comments

Mesclado em dcd0f73. Os testes foram rodados com os mesmos comandos que o build usa (extensão e desafios), não com build.ps1 no worktree.
