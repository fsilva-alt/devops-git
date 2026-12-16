# 03: O Git espera a mensagem: Usar esta mensagem

**What to build:** Quando o Git abre a aba da mensagem (`git merge`, `git pull`, `git commit` sem `-m`, `git revert`, `git commit --amend`), o aluno está olhando o terminal parado. A aba vem para frente e aparece o aviso "O Git está esperando a mensagem do merge." (ou "do commit.") com o botão **Usar esta mensagem**. O botão salva a mensagem e fecha a aba, e o comando no terminal continua. Fechar a aba no × tem o mesmo efeito. Se o aluno clicar em **Verificar** com o Git esperando, o aviso diz o mesmo. O guia do professor usa as mesmas palavras.

O Git continua se comportando como fora do curso: o curso não desliga o editor de mensagem do merge.

**Blocked by:** 01 (Abas com × e abas fixas)

**Status:** ready-for-agent

- [ ] Quando o Git abre `MERGE_MSG` ou `COMMIT_EDITMSG`, a aba vem para frente e o aviso aparece com o botão **Usar esta mensagem**
- [ ] O aviso diz "do merge" para `MERGE_MSG` e "do commit" para `COMMIT_EDITMSG`
- [ ] **Usar esta mensagem** salva e fecha a aba, e o comando no terminal termina usando a mensagem da aba
- [ ] Fechar a aba no × também libera o terminal
- [ ] **Verificar** com o Git esperando mostra a instrução nova, sem Ctrl+S nem Ctrl+W
- [ ] A linha "O Git está esperando uma mensagem" do guia do professor usa as mesmas palavras
- [ ] O terminal do curso continua abrindo o editor no merge (a edição da mensagem não é desligada)
