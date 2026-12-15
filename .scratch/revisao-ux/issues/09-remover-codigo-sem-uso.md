# 09: Remover código e dados sem uso

**What to build:** Nada muda para o aluno. Sai da extensão o que é calculado ou guardado e nunca aparece, e os estados que não podem acontecer: a estimativa de minutos restantes do curso (decidimos não mostrar uma contagem regressiva numa aula ao vivo), o registro de que a solução foi vista (a solução fica livre, sem nota), os estados "Curso offline" e "não configurado" da conexão com o GitHub (o login pelo navegador está sempre disponível), o estado de ocupado reservado ao GitHub que nunca é usado e o caminho de pasta "criada pelo git clone" que nenhum capítulo usa.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] A estimativa de minutos restantes não é mais calculada
- [x] O progresso não guarda mais se a solução foi vista; um arquivo de progresso antigo com esse campo continua abrindo normalmente
- [x] Os estados de conexão "offline" e "não configurado" saem do modelo e da interface; a seção do GitHub mostra os mesmos estados de hoje para quem usa o curso
- [x] O estado de ocupado sem uso e o caminho de pasta gerada pelo clone saem, junto com as mensagens que só eles mostravam
- [x] Os testes da extensão passam; os testes que só cobriam o que saiu são removidos

## Comments

Mesclado em c4fa6ee.
