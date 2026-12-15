# 05: Cada pasta do desafio mantém seu terminal

**What to build:** Trocar de módulo não mata mais o que está rodando no terminal. Hoje, clicar em outro cartão fecha o terminal; o aluno que estava no meio de um `git add -p` (desafio 08) ou com o editor da mensagem de commit aberto perde tudo quando o professor anuncia o próximo número. Cada pasta do desafio passa a ter o seu terminal: ao sair do módulo ele fica escondido, e ao voltar o aluno encontra o terminal como deixou. Isso cumpre o que o README já promete ("Se o terminal estava só escondido, o comando em andamento continua lá").

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Trocar de módulo esconde o terminal do módulo anterior sem encerrá-lo; um comando em andamento continua rodando
- [x] Voltar a um módulo mostra o terminal da pasta dele, com o histórico e o comando em andamento
- [x] 06 e 07, que usam a mesma pasta, usam o mesmo terminal
- [x] Módulos sem pasta do desafio usam um terminal na pasta dos desafios, como hoje
- [x] O botão Terminal da barra de status e "Novo terminal na pasta certa" agem sobre o terminal do módulo ativo
- [x] Recomeçar um desafio encerra o terminal daquela pasta antes de recriá-la (o recomeço continua funcionando com um terminal aberto dentro da pasta, no Windows)
- [x] Os terminais escondidos não se acumulam sem limite numa aula longa (um por pasta do desafio)

## Comments

Mesclado em c1b2662. A conferir na interface real: com vários terminais, o painel do VS Code lista um Git Bash por pasta do desafio visitada.
