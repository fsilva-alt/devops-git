# 01: Abas com × e abas fixas

**What to build:** O aluno fecha no × qualquer aba que o curso não precisa manter: a mensagem que o Git abre (`MERGE_MSG`, `COMMIT_EDITMSG`), o Diagnóstico, o guia do professor, o cronograma e as configurações. As abas que o curso mantém abertas ficam fixadas, sem ×: os slides, o grafo, os arquivos da pasta do desafio e o gitconfig do curso no desafio 00. Ctrl+W e o clique do meio não as fecham, seja qual for o caminho por onde o arquivo foi aberto: pelo próprio curso, pela lista **Arquivos**, por **Novo arquivo** ou pelo comando `code` no terminal. Ctrl+W, Ctrl+F4 e os outros atalhos de fechar voltam a ser os do editor: o curso não os redefine mais. Se uma aba fixada for fechada mesmo assim (botão direito → Fechar, Fechar todos), ela volta como hoje, com o aviso uma vez por sessão.

Hoje nenhuma aba tem ×, e Ctrl+W só fecha a mensagem do Git; nas outras abas ele só mostra o aviso de que tudo fica aberto.

Decisão: o × volta para todas as abas e some nas abas fixadas (pinned) do editor, escondendo a ação de desafixar. O editor já recusa Ctrl+W e o clique do meio em abas fixadas.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] A mensagem do Git, o Diagnóstico, o guia do professor, o cronograma e as configurações mostram × e fecham pelo ×, por Ctrl+W e pelo clique do meio
- [x] Slides, grafo, arquivos da pasta do desafio e o gitconfig do curso não mostram ×, e Ctrl+W e o clique do meio não os fecham
- [x] Um arquivo da pasta do desafio aberto pela lista **Arquivos**, por **Novo arquivo** ou por `code` no terminal também fica fixado
- [x] Uma aba fixada fechada pelo menu (Fechar, Fechar todos) volta, e o aviso aparece só uma vez por sessão
- [x] Trocar de módulo e Recomeçar continuam fechando os arquivos do módulo anterior
- [x] O curso não redefine mais Ctrl+W, Ctrl+F4 nem os outros atalhos de fechar
- [x] Testes cobrem quais abas ficam fixadas; o teste de fumaça não usa mais o atalho antigo

## Comments

Feito em f6b35fa, com ajustes da revisão em 903c979. As abas fixadas usam o pin do editor com a ação de desafixar escondida; como o "Fechar todos" do editor deixa as fixadas abertas, o curso fecha todas pela API quando monta o layout do zero. O grafo fechado pelo menu da aba continua só recolhido, como o botão do grafo (não volta sozinho); os slides e os arquivos do curso voltam, com o aviso uma vez por sessão. O tipo de aba ficou `courseFile` (arquivos da pasta do desafio e o gitconfig do curso). Conferido no editor real pelo teste de fumaça (modo dev).
