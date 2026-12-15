# 04: Painel de aprovação completo e duradouro

**What to build:** Quem reabre um desafio verificado, inclusive depois de fechar e abrir o curso, vê o mesmo painel de aprovação de quando passou: "✓ Desafio NN verificado", a linha "Avise o professor com “NN OK”…", a pergunta para discussão e "Próximo →". Hoje, depois de reiniciar, aparece só "✓ Verificado anteriormente". O painel ganha um botão **Copiar “NN OK”**, para o aluno colar o sinal no chat de uma aula online. Se um desafio verificado falhar numa nova verificação, o painel mostra "Verificado antes. Agora: N pontos para ajustar" acima da lista de problemas, sem dar a entender que o aluno nunca passou.

**Blocked by:** 03 (✓ significa desafio verificado)

**Status:** resolved

- [x] Depois de reiniciar o curso, um desafio verificado mostra o painel de aprovação completo (sinal, pergunta, atividade extra quando houver, "Próximo →")
- [x] O painel de aprovação tem um botão Copiar que põe exatamente `NN OK` (ex.: `05 OK`) na área de transferência e mostra "Copiado"
- [x] Uma verificação que falha num desafio verificado mostra "Verificado antes. Agora: N pontos para ajustar" e a lista de problemas com as dicas
- [x] Recomeçar apaga o resultado guardado: o desafio volta a mostrar só os passos
- [x] O resultado guardado não inclui nada que não apareça no painel (nem token, nem saída bruta do terminal)
- [x] Os testes de progresso cobrem reabrir um desafio verificado depois de reiniciar

## Comments

Mesclado em f5c61d0.
