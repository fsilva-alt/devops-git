# 02: Vocabulário do glossário na interface e nos documentos

**What to build:** O aluno encontra uma palavra para cada coisa, a mesma do GLOSSARY.md. A parte prática de um módulo é sempre "Desafio" (hoje também aparece como "a prática", "Tarefa" e "exercícios"); a pasta onde ele trabalha é a "pasta do desafio", e a pasta que reúne todas é a "pasta dos desafios" (hoje "laboratório", "Laboratório recriado", "pasta dos exercícios"). O painel de slides se chama "Slides · NN", e "Aula" passa a significar só a sessão ao vivo.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Nenhum texto visível ao aluno usa "prática", "exercício(s)", "tarefa" ou "laboratório" para o desafio ou sua pasta (botões, títulos, avisos, diálogos, Ajuda, menus, comandos)
- [x] "Abrir a prática →" e equivalentes dizem "Desafio"; a mensagem depois de Recomeçar fala em pasta do desafio
- [x] O painel de slides se chama "Slides · NN" (ou "Slides" num módulo sem desafio); "lista de aulas" vira "lista de módulos"
- [x] O README e o guia do professor usam os mesmos termos e os rótulos exatos dos botões
- [x] Os nomes internos (`lab`, `exercise`, `labs`) não mudam
- [x] Os testes da extensão passam, ajustados aos textos novos

## Comments

Mesclado em 10721c7. O teste vocabulario.test.js passa a falhar se uma palavra evitada pelo glossário voltar a um texto do aluno.
