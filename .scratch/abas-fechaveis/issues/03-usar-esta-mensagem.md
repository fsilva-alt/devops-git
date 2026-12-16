# 03: O Git espera a mensagem: Usar esta mensagem

**What to build:** Quando o Git abre a aba da mensagem (`git merge`, `git pull`, `git commit` sem `-m`, `git revert`, `git commit --amend`), o aluno está olhando o terminal parado. A aba vem para frente e aparece o aviso "O Git está esperando a mensagem do merge." (ou "do commit.") com o botão **Usar esta mensagem**. O botão salva a mensagem e fecha a aba, e o comando no terminal continua. Fechar a aba no × tem o mesmo efeito. Se o aluno clicar em **Verificar** com o Git esperando, o aviso diz o mesmo. O guia do professor usa as mesmas palavras.

O Git continua se comportando como fora do curso: o curso não desliga o editor de mensagem do merge.

**Blocked by:** 01 (Abas com × e abas fixas)

**Status:** resolved

- [x] Quando o Git abre `MERGE_MSG` ou `COMMIT_EDITMSG`, a aba vem para frente e o aviso aparece com o botão **Usar esta mensagem**
- [x] O aviso diz "do merge" para `MERGE_MSG` e "do commit" para `COMMIT_EDITMSG`
- [x] **Usar esta mensagem** salva e fecha a aba, e o comando no terminal termina usando a mensagem da aba
- [x] Fechar a aba no × também libera o terminal
- [x] **Verificar** com o Git esperando mostra a instrução nova, sem Ctrl+S nem Ctrl+W
- [x] A linha "O Git está esperando uma mensagem" do guia do professor usa as mesmas palavras
- [x] O terminal do curso continua abrindo o editor no merge (a edição da mensagem não é desligada)

## Comments

Feito em 76e836f, com ajustes da revisão em 903c979. A mensagem fica na coluna em que o Git a abriu (mover a aba é fechar e abrir, e o aviso apareceria duas vezes). TAG_EDITMSG, SQUASH_MSG e a lista do rebase também ganham aviso, com o texto de cada um. Verificar, trocar de módulo e Recomeçar com o Git esperando trazem a mensagem para frente com o mesmo aviso. O teste de fumaça digita `git commit -e` no terminal do desafio, com o `core.editor` do curso, e aceita o aviso.
