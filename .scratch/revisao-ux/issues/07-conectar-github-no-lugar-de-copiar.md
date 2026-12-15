# 07: Conectar GitHub no lugar de Copiar

**What to build:** Nos desafios 06, 07 e 16 sem conexão com o GitHub, os comandos de rede (`git push`, `pull`, `fetch`, `clone`, `remote add`, `gh`…) hoje aparecem sem o botão Copiar e sem explicação. Passam a mostrar, no lugar de Copiar, um botão **Conectar GitHub** que inicia a conexão. Quando a conexão fica ativa, os botões voltam a ser Copiar. A solução fica ao lado do problema, não só na seção do GitHub na lista de módulos.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Sem conexão (ou com a conexão expirada ou recusada), cada comando de rede mostra "Conectar GitHub" no lugar de Copiar
- [ ] Clicar nesse botão inicia a mesma conexão do botão da lista de módulos
- [ ] Ao conectar, os comandos passam a ter Copiar sem precisar trocar de módulo
- [ ] Se a sessão expira durante o desafio, os botões voltam a "Conectar GitHub"
- [ ] Comandos que não usam a rede continuam com Copiar em qualquer estado
