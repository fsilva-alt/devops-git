# 08: Ações só onde fazem sentido

**What to build:** Cada botão e cada item de menu que o aluno vê faz algo visível. Recomeçar aparece só nos módulos que têm pasta do desafio: hoje "Antes de começar" e o 00 também têm o botão, e ele não muda nada que o aluno perceba. "Apagar dados e reiniciar" sai do menu ⋯ da lista de módulos, onde fica ao lado de "Desconectar GitHub", e continua na Ajuda e na paleta de comandos, com a confirmação. Os comandos de próximo e anterior slide saem da paleta: a troca de slides é só pelos botões do painel, sem atalho de teclado. O comando de mostrar dica deixa de se chamar "Ver solução".

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Cartões sem pasta do desafio (como "Antes de começar" e 00) não têm botão Recomeçar nem o item no menu do botão direito
- [x] O desafio 07 continua com Recomeçar, que recomeça 06 e 07 juntos, como hoje
- [x] "Apagar dados e reiniciar" não aparece no menu ⋯ da lista de módulos; continua na Ajuda e na paleta, com a mesma confirmação
- [x] Próximo e anterior slide não aparecem na paleta de comandos; os botões e os pontos do painel continuam funcionando
- [ ] Nenhum comando visível tem um título que descreve outra ação (o de dica diz "dica")

## Comments

Mesclado em 3a25b92. O último critério partia de uma premissa errada: o comando abre a solução completa, então o título "Ver solução" estava certo e foi mantido; só o id interno mudou (showHint → showAnswer).
