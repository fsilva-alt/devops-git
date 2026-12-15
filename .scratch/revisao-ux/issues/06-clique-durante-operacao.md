# 06: Clique durante uma operação não se perde

**What to build:** Enquanto um módulo está abrindo ou uma verificação está rodando (até 90 s; 06, 07 e 16 dependem da rede), os cliques nos cartões hoje são ignorados sem aviso, e o aluno conclui que o curso travou. Agora o último cartão clicado fica marcado como "a seguir" e abre assim que a etapa atual termina. Continua valendo uma transição de cada vez.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Clicar num cartão durante uma operação marca esse cartão visivelmente como pendente
- [ ] Ao terminar a operação, o módulo pendente abre; se o aluno clicou em vários, abre só o último
- [ ] Clicar de novo no cartão ativo enquanto ele está ocupado cancela o pendente
- [ ] Uma verificação nunca roda na pasta de um módulo diferente do que estava ativo quando ela começou
- [ ] O mesmo vale para "Escolher módulo…" e para os links entre capítulos
