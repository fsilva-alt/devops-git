# 02: Diagnóstico somente leitura

**What to build:** O Diagnóstico do curso abre como documento somente leitura, com o mesmo conteúdo de hoje. Fechar a aba nunca pergunta se o aluno quer salvar. O aluno continua selecionando e copiando o trecho que vai mostrar ao professor. Abrir o Diagnóstico de novo gera um relatório novo.

Hoje ele abre como documento sem título: fechar pergunta "Deseja salvar…?", e a aba fica aberta mesmo depois de trocar de módulo.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] O Diagnóstico mostra o mesmo conteúdo e continua removendo tokens e senhas em URLs
- [x] O texto não pode ser editado, mas pode ser selecionado e copiado
- [x] Fechar a aba pelo menu do botão direito ou pelo clique do meio não pergunta nada; depois do ticket 01, o mesmo vale para o × e para Ctrl+W
- [x] Abrir o Diagnóstico de novo mostra um relatório gerado na hora, não o anterior

## Comments

Feito em c667053: documento `gitcourse:` somente leitura, sempre a mesma aba, regenerado a cada abertura. Conferido no editor real pelo teste de fumaça (modo dev).
