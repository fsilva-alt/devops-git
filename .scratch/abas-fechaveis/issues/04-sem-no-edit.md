# 04: Sem --no-edit nos desafios

**What to build:** Os slides, os passos dos desafios, as soluções (**Ver solução**) e as dicas de **Verificar** deixam de recomendar `--no-edit` em `git merge`, `git pull`, `git commit` depois de um conflito e `git revert`. O texto explica que o Git abre a aba com a mensagem pronta e que **Usar esta mensagem** a aceita. A nota "Terminal travado depois do merge?" do desafio 04 sai: a aba passa a ser o caminho normal.

`git commit --amend --no-edit` continua no desafio 12, porque é uma variante do amend que a aula ensina. As soluções automáticas dos testes continuam com `--no-edit`, porque nelas não há ninguém para clicar no botão.

**Blocked by:** 03 (O Git espera a mensagem: Usar esta mensagem)

**Status:** resolved

- [x] Nenhum slide, passo, solução ou dica recomenda `--no-edit` para merge, pull, commit depois de conflito ou revert (desafios 04, 05, 12, 14 e 15)
- [x] Onde o Git abre a aba da mensagem, o texto diz o que fazer: **Usar esta mensagem** ou o × da aba
- [x] A nota "Terminal travado depois do merge?" não aparece mais
- [x] `git commit --amend --no-edit` continua no desafio 12
- [x] As verificações aceitam o merge e o revert tanto com a mensagem sugerida quanto com uma mensagem editada
- [x] Os testes dos desafios e o teste de vocabulário passam

## Comments

Feito em ade2522, com ajustes da revisão em 903c979 (as dicas em texto dizem para clicar em Usar esta mensagem; as que são só um comando continuam copiáveis). A verificação do 12 reconhece o revert pelo conteúdo (o inverso exato do commit do erro, por patch-id), não pelo título: aceita uma mensagem reescrita e também uma correção à mão idêntica, porque as verificações olham o estado do repositório, não os comandos usados.
