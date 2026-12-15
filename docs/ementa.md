# Ementa — Curso de Git (GitCourse)

| Item | Definição |
|---|---|
| Formato | Aula ao vivo, online ou presencial, com os desafios feitos no GitCourse, um editor com slides, terminal Git Bash e grafo do Git, num único executável para Windows |
| Duração | 3 horas |
| Turma | Cerca de 100 pessoas |
| Público | Iniciantes, sem experiência prévia com Git |
| Pré-requisitos | Windows 10 ou 11 (64 bits), cerca de 1,5 GB livres em disco. Os desafios 06, 07 e 16 exigem internet e uma conta no GitHub |
| Preparação | Baixar o `GitCourse.exe` e abri-lo uma vez antes do dia da aula (a primeira abertura prepara o curso em 1 a 2 minutos) |

## Objetivos de aprendizagem

Ao final da aula, cada aluno terá praticado como

- escolher o que entra em cada commit e escrever mensagens claras
- trabalhar em branches e resolver conflitos de merge
- publicar uma branch e revisar um pull request no GitHub
- investigar o histórico e desfazer mudanças
- sincronizar o trabalho com o de um colega
- contribuir com uma receita por meio de um fork.

## Conteúdo por parte

Os módulos do curso estão agrupados em partes, cada uma identificada pelo tema. A turma se localiza pelo número do desafio. Até o intervalo, a aula cobre commit, branch, merge e pull request. Depois do intervalo vêm staging seletivo, histórico, desfazer mudanças, stash e sincronização com remotos.

| Parte | Desafios | Conteúdo |
|---|---|---|
| Abertura | 00 | Teste do terminal com `git --version`; o que é o Git e o GitHub; identidade (`config`) |
| Fundamentos | 01 | O que é controle de versão; commit como snapshot; as três áreas; `init`, `status` |
| Registrando mudanças | 02 | `add`, `commit`, `diff`, `diff --staged`, `log`; o que é uma boa mensagem de commit |
| Branches | 03 e 04 | Branch como ponteiro; `HEAD`; `switch`; merge fast-forward e de três vias; `branch -d` |
| Conflitos | 05 | Por que acontecem; marcadores; resolução; `merge --abort` |
| Pull requests | 06 e 07 | Local e remoto; `origin`; `remote add`; `push -u` e upstream; branch, push, pull request, merge no remoto, `pull` |
| Staging seletivo | 08 e 09 | Commits pequenos e coesos; `add -p`; `.gitignore`; `rm --cached` |
| Histórico | 10 | `log --oneline --graph`, `show`, `blame`, `log -S`, `log --author`, `log -- arquivo` |
| Desfazendo | 11 e 12 | `restore`, `restore --staged`, `commit --amend`, `revert`; por que não reescrever o histórico compartilhado |
| Stash | 13 | Guardar trabalho pela metade para trocar de contexto |
| Remotos | 14, 15 e 16 | `clone`; `origin/main`; `fetch` e `pull`; `push` rejeitado; ahead/behind; fork e remoto `upstream` |

## Cronograma

| Horário | Bloco | Conteúdo |
|---|---|---|
| 0:00–0:10 | Abertura | Teste com `git --version`, sinais de ajuda, **Desafio 00** (identidade) guiado |
| 0:10–0:18 | Fundamentos | Controle de versão, commits como snapshots, as três áreas, `init`, `status` |
| 0:18–0:24 | **Desafio 01** | Meu primeiro repositório |
| 0:24–0:30 | Registrando mudanças | `add`, `commit`, `diff`, `diff --staged`, `log`, boas mensagens |
| 0:30–0:36 | **Desafio 02** | Registrando mudanças |
| 0:36–0:43 | Branches | Branch como ponteiro, `HEAD`, `switch`, merge fast-forward e de três vias |
| 0:43–0:48 | **Desafio 03** | Branch de funcionalidade |
| 0:48–0:54 | **Desafio 04** | Caminhos que divergem |
| 0:54–0:59 | Conflitos | Por que acontecem, marcadores, resolução, `merge --abort` |
| 0:59–1:06 | **Desafio 05** | Resolva o conflito |
| 1:06–1:11 | Pull requests | Local e remoto, `origin`, `push -u`, pull request, merge no remoto, `pull` |
| 1:11–1:16 | **Desafio 06** | Seu primeiro push |
| 1:16–1:23 | **Desafio 07** | Seu primeiro pull request |
| 1:23–1:33 | Intervalo | |
| 1:33–1:37 | Staging seletivo | Commits pequenos e coesos, `.gitignore` |
| 1:37–1:42 | **Desafio 08** | Commit cirúrgico |
| 1:42–1:47 | **Desafio 09** ⏱ | Ignorando o que não importa |
| 1:47–1:52 | Histórico | `log --oneline --graph`, `show`, `blame`, `log -S`, `log --author` |
| 1:52–1:58 | **Desafio 10** | Detetive do histórico |
| 1:58–2:04 | Desfazendo | `restore`, `restore --staged`, `commit --amend`, `revert` |
| 2:04–2:09 | **Desafio 11** | Desfazendo antes do commit |
| 2:09–2:15 | **Desafio 12** | Desfazendo depois do commit |
| 2:15–2:18 | Stash | Guardar trabalho pela metade para trocar de contexto |
| 2:18–2:23 | **Desafio 13** ⏱ | Guardando para depois |
| 2:23–2:27 | Remotos | `clone`, `origin/main`, `fetch` e `pull`, `push` rejeitado, ahead/behind |
| 2:27–2:33 | **Desafio 14** | O colega invisível |
| 2:33–2:40 | **Desafio 15** ⏱ | Conflito com o colega |
| 2:40–2:55 | **Desafio 16** | Contribua com um fork |
| 2:55–3:00 | Encerramento | Revisar as propostas de receita em duplas |

### Distribuição do tempo

| Tipo de bloco | Minutos |
|---|---:|
| Desafios (01 a 16) | 102 |
| Conteúdo expositivo | 53 |
| Abertura (inclui o desafio 00) | 10 |
| Intervalo | 10 |
| Encerramento | 5 |
| **Total** | **180** |

### Folga de tempo

O cronograma completo ocupa as 3 horas previstas. Para uma primeira turma, reserve tempo para perguntas e retomadas. Se houver atraso, os desafios **09, 13 e 15** (⏱) podem ficar para depois da aula, liberando até 17 minutos.

## Os 17 desafios

O curso abre o terminal na pasta de cada desafio. O **00** configura a autoria. O **07** usa a pasta do **06**. O curso confere os desafios 06, 07 e 16 no GitHub. Nos desafios 14 e 15, o colega e o remoto ficam no próprio computador.

| # | Desafio | Tempo | Estado inicial | O que fazer | Verificação |
|---|---|---:|---|---|---|
| 00 | Configure sua identidade | 3 | Git sem `user.name`/`user.email` | `git config --global` para nome e e-mail | Identidade definida e diferente do exemplo |
| 01 | Meu primeiro repositório | 6 | Pasta com 3 receitas, sem `.git` | `init`, `status`, `add` (um e depois todos), primeiro commit | Repositório com ≥1 commit e árvore limpa |
| 02 | Registrando mudanças | 6 | Repositório com 1 commit | Ciclo editar/`diff`/`add`/`diff --staged`/`commit`, 3 vezes | ≥4 commits, mensagens distintas, árvore limpa |
| 03 | Branch de funcionalidade | 5 | `main` com 2 commits | `switch -c`, 2 commits, voltar, merge fast-forward | `main` tem os commits, sem merge commit |
| 04 | Caminhos que divergem | 6 | `main` e `feature/bebidas` divergiram | Merge de três vias, `log --graph --all`, `branch -d` | Existe merge commit, branch removida |
| 05 | Resolva o conflito | 7 | `main` e `ajuste-preco` mudam a mesma linha | Merge, resolver, `add`, `commit`; extra: `merge --abort` | Sem marcadores, commit de merge criado |
| 06 | Seu primeiro push | 5 | Repositório local sem remoto | Criar `aprendizados.md`, commit, `remote add`, `push -u` | `HEAD` = `origin/main`, upstream definido |
| 07 | Seu primeiro pull request | 7 | Mesma pasta, já ligada ao remoto do 06 | Branch, `push -u`, PR, merge no remoto, `pull`, `branch -d` | `main` sincronizada, branch apagada |
| 08 | Commit cirúrgico | 5 | 2 arquivos modificados, sem relação | Um commit por arquivo | Cada commit toca 1 arquivo; extra: `add -p` |
| 09 | Ignorando o que não importa ⏱ | 5 | `*.log`, `build/`, `.env` soltos | Criar e commitar `.gitignore`, `check-ignore -v` | Tudo ignorado; extra: `rm --cached` de log rastreado |
| 10 | Detetive do histórico | 6 | 12 commits de 4 autores | Responder 3 perguntas em `respostas.txt` | Respostas conferem |
| 11 | Desfazendo antes do commit | 5 | Arquivo estragado + arquivo na staging por engano | `restore` e `restore --staged` | Arquivo original, staging vazia, nenhum commit |
| 12 | Desfazendo depois do commit | 6 | Último commit com erro de digitação; commit antigo com bug | `commit --amend`, `revert` | Mensagem corrigida, bug removido, commit antigo preservado |
| 13 | Guardando para depois ⏱ | 5 | Trabalho pela metade + urgência na `main` | `stash`, corrigir na `main`, `stash pop` | Correção na `main`, trabalho recuperado, stash vazio |
| 14 | O colega invisível | 6 | Clone de um bare local | Commit, `colega.sh 14`, push rejeitado, `pull`, `push` | Remoto tem os dois commits |
| 15 | Conflito com o colega ⏱ | 7 | Mesmo cenário, mesma linha | `fetch`, `log main..origin/main`, `pull`, resolver, `push` | Remoto atualizado, sem marcadores |
| 16 | Contribua com um fork | 15 | Livro de pizzas da turma | Criar fork, clonar, configurar `upstream`, publicar a receita e enviar a proposta | O projeto da turma recebeu a versão publicada da receita |
