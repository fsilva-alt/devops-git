# 03: ✓ significa desafio verificado

**What to build:** O ✓ de um cartão quer dizer uma só coisa: o desafio passou na verificação pelo menos uma vez. Um desafio verificado continua verificado mesmo que uma verificação posterior falhe (por exemplo, o aluno passou no 05 e depois testou `git reset` na mesma pasta); só Recomeçar desfaz. Cartões sem desafio, como "Antes de começar", nunca mostram ✓, e o estado "visto" deixa de existir.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Passar na verificação marca o desafio como verificado: ✓ no cartão e +1 em "X de 17 desafios verificados"
- [x] Uma verificação que falha depois não remove o ✓ nem diminui a contagem
- [x] Recomeçar o desafio remove o ✓ (para 06 e 07, os dois juntos)
- [x] Cartões sem desafio não mostram ✓ nem "visto", nem na primeira abertura do curso
- [x] A contagem das partes e o rótulo de acessibilidade dos cartões usam "verificado", não "concluído" nem "visto"
- [x] Um progresso salvo por uma versão anterior com um desafio "em andamento" depois de ter passado continua aparecendo como antes (nada é promovido a verificado sem ter passado)
- [x] Os testes do modelo dos cartões cobrem: passar, falhar depois de passar, recomeçar, cartão sem desafio

## Comments

Mesclado em 212ac53.
