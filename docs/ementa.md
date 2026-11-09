# Ementa — Curso de Git no GitHub Codespaces

| Item | Definição |
|---|---|
| Formato | Aula síncrona via Zoom, com prática no Codespace individual de cada pessoa |
| Duração | 3 horas |
| Turma | Cerca de 100 pessoas |
| Público | Iniciantes, sem experiência prévia com Git |
| Pré-requisitos | Conta GitHub pessoal e navegador atualizado |
| Preparação | Criar um Codespace em branco e executar o comando de instalação antes do dia da aula |

## Objetivos de aprendizagem

Ao final, a pessoa deverá ser capaz de:

- explicar as três áreas do Git: diretório de trabalho, staging area e repositório;
- criar commits bem delimitados, com mensagens claras;
- trabalhar com branches e resolver conflitos de merge;
- publicar um repositório no GitHub e abrir um pull request;
- investigar o histórico de um projeto;
- desfazer mudanças com segurança, antes e depois do commit;
- sincronizar com um repositório remoto que outras pessoas também atualizam;
- contribuir com outro projeto usando fork, clone e PR para o repositório original.

## Conteúdo por módulo

Até o intervalo, a aula cobre commit, branch, merge e pull request. Depois do intervalo vêm staging seletivo, histórico, desfazer mudanças, stash e sincronização com remotos.

| Módulo | Conteúdo |
|---|---|
| 1. Fundamentos | O que é controle de versão; commit como snapshot; as três áreas; `init`, `status`; identidade (`config`) |
| 2. Registrando mudanças | `add`, `commit`, `diff`, `diff --staged`, `log`; o que é uma boa mensagem de commit |
| 3. Branches | Branch como ponteiro; `HEAD`; `switch`; merge fast-forward e de três vias; `branch -d` |
| 4. Conflitos | Por que acontecem; marcadores; resolução; `merge --abort` |
| 5. Pull requests | Local e remoto; `origin`; `remote add`; `push -u` e upstream; branch, push, pull request, merge na web, `pull` |
| 6. Staging seletivo | Commits pequenos e coesos; `add -p`; `.gitignore`; `rm --cached` |
| 7. Histórico | `log --oneline --graph`, `show`, `blame`, `log -S`, `log --author`, `log -- arquivo` |
| 8. Desfazendo | `restore`, `restore --staged`, `commit --amend`, `revert`; por que não reescrever o histórico compartilhado |
| 9. Stash | Guardar trabalho pela metade para trocar de contexto |
| 10. Remotos | `clone`; `origin/main`; `fetch` e `pull`; `push` rejeitado; ahead/behind; fork e remoto `upstream` |

## Cronograma

| Horário | Bloco | Conteúdo |
|---|---|---|
| 0:00–0:10 | Abertura | Logística do Zoom, abrir o Codespace, **Desafio 0** (identidade) guiado |
| 0:10–0:18 | Módulo 1 | Controle de versão, commits como snapshots, as três áreas, `init`, `status` |
| 0:18–0:24 | **Desafio 1** | Meu primeiro repositório |
| 0:24–0:30 | Módulo 2 | `add`, `commit`, `diff`, `diff --staged`, `log`, boas mensagens |
| 0:30–0:36 | **Desafio 2** | Registrando mudanças |
| 0:36–0:43 | Módulo 3 | Branch como ponteiro, `HEAD`, `switch`, merge fast-forward e de três vias |
| 0:43–0:48 | **Desafio 3** | Branch de funcionalidade |
| 0:48–0:54 | **Desafio 4** | Caminhos que divergem |
| 0:54–0:59 | Módulo 4 | Conflitos: por que acontecem, marcadores, resolução, `merge --abort` |
| 0:59–1:06 | **Desafio 5** | Resolva o conflito |
| 1:06–1:11 | Módulo 5 | Local e remoto, `origin`, `push -u`, pull request, merge na web, `pull` |
| 1:11–1:16 | **Desafio 6** | Publique no GitHub |
| 1:16–1:23 | **Desafio 7** | Seu primeiro pull request |
| 1:23–1:33 | Intervalo | |
| 1:33–1:37 | Módulo 6 | Commits pequenos e coesos, `.gitignore` |
| 1:37–1:42 | **Desafio 8** | Commit cirúrgico |
| 1:42–1:47 | **Desafio 9** ⏱ | Ignorando o que não importa |
| 1:47–1:52 | Módulo 7 | `log --oneline --graph`, `show`, `blame`, `log -S`, `log --author` |
| 1:52–1:58 | **Desafio 10** | Detetive do histórico |
| 1:58–2:04 | Módulo 8 | `restore`, `restore --staged`, `commit --amend`, `revert` |
| 2:04–2:09 | **Desafio 11** | Desfazendo antes do commit |
| 2:09–2:15 | **Desafio 12** | Desfazendo depois do commit |
| 2:15–2:18 | Módulo 9 | Stash |
| 2:18–2:23 | **Desafio 13** ⏱ | Guardando para depois |
| 2:23–2:27 | Módulo 10 | `clone`, `origin/main`, `fetch` e `pull`, `push` rejeitado, ahead/behind |
| 2:27–2:33 | **Desafio 14** | O colega invisível |
| 2:33–2:40 | **Desafio 15** ⏱ | Conflito com o colega |
| 2:40–2:55 | **Desafio 16** | Contribua com um fork |
| 2:55–3:00 | Encerramento | Salvar o trabalho, parar ou excluir o Codespace, próximos passos |

### Distribuição do tempo

| Tipo de bloco | Minutos |
|---|---:|
| Desafios (1 a 16) | 102 |
| Conteúdo expositivo | 53 |
| Abertura (inclui Desafio 0) | 10 |
| Intervalo | 10 |
| Encerramento | 5 |
| **Total** | **180** |

### Folga de tempo

O cronograma ocupa as 3 horas previstas. Se houver atraso, os desafios **9, 13 e 15** (⏱) podem ficar como tarefa para depois da aula, liberando até 17 minutos.

## Os 17 desafios

Os desafios 1 a 15 ficam em `~/labs/NN-nome/`, cada um com seu próprio histórico Git. A exceção é o desafio 7, que usa a mesma pasta do 6, cujo conteúdo foi publicado em um novo repositório na conta GitHub do aluno. No desafio 0, o aluno configura sua identidade global no Git. No desafio 16, o aluno faz um fork de `fsilva-alt/receitas-de-pizza` e o clona em `~/labs/16-contribua-com-um-fork`; a conferência é manual pelo PR no projeto original. Os enunciados completos estão em `exercises/`.

| # | Desafio | Tempo | Estado inicial | Tarefa | Verificação |
|---|---|---:|---|---|---|
| 0 | Configure sua identidade | 3 | Git sem `user.name`/`user.email` | `git config --global` para nome e e-mail | Identidade definida e diferente do exemplo |
| 1 | Meu primeiro repositório | 6 | Pasta com 3 receitas, sem `.git` | `init`, `status`, `add` (um e depois todos), primeiro commit | Repositório com ≥1 commit e árvore limpa |
| 2 | Registrando mudanças | 6 | Repositório com 1 commit | Ciclo editar/`diff`/`add`/`diff --staged`/`commit`, 3 vezes | ≥4 commits, mensagens distintas, árvore limpa |
| 3 | Branch de funcionalidade | 5 | `main` com 2 commits | `switch -c`, 2 commits, voltar, merge fast-forward | `main` tem os commits, sem merge commit |
| 4 | Caminhos que divergem | 6 | `main` e `feature/bebidas` divergiram | Merge de três vias, `log --graph --all`, `branch -d` | Existe merge commit, branch removida |
| 5 | Resolva o conflito | 7 | `main` e `ajuste-preco` mudam a mesma linha | Merge, resolver, `add`, `commit`; extra: `merge --abort` | Sem marcadores, merge concluído |
| 6 | Publique no GitHub | 5 | Repositório local sem remoto | Criar `aprendizados.md`, commit, criar repositório vazio no GitHub, `remote add`, `push -u` | `HEAD` = `origin/main`, upstream definido |
| 7 | Seu primeiro pull request | 7 | Mesma pasta, já ligada ao GitHub | Branch, `push -u`, PR, merge na web, `pull`, `branch -d` | `main` sincronizada, branch apagada |
| 8 | Commit cirúrgico | 5 | 2 arquivos modificados, sem relação | Um commit por arquivo | Cada commit toca 1 arquivo; extra: `add -p` |
| 9 | Ignorando o que não importa ⏱ | 5 | `*.log`, `build/`, `.env` soltos | Criar e commitar `.gitignore`, `check-ignore -v` | Tudo ignorado; extra: `rm --cached` de log rastreado |
| 10 | Detetive do histórico | 6 | 12 commits de 4 autores | Responder 3 perguntas em `respostas.txt` | Respostas conferem |
| 11 | Desfazendo antes do commit | 5 | Arquivo estragado + arquivo na staging por engano | `restore` e `restore --staged` | Arquivo original, staging vazia, nenhum commit |
| 12 | Desfazendo depois do commit | 6 | Último commit com erro de digitação; commit antigo com bug | `commit --amend`, `revert` | Mensagem corrigida, bug removido, commit antigo preservado |
| 13 | Guardando para depois ⏱ | 5 | Trabalho pela metade + urgência na `main` | `stash`, corrigir na `main`, `stash pop` | Correção na `main`, trabalho recuperado, stash vazio |
| 14 | O colega invisível | 6 | Clone de um bare local | Commit, `colega.sh 14`, push rejeitado, `pull`, `push` | Remoto tem os dois commits |
| 15 | Conflito com o colega ⏱ | 7 | Mesmo cenário, mesma linha | `fetch`, `log main..origin/main`, `pull`, resolver, `push` | Remoto atualizado, sem marcadores |
| 16 | Contribua com um fork | 15 | Repositório público `fsilva-alt/receitas-de-pizza` | Fork, clone, `upstream`, receita em uma branch, push no fork e PR para o original | Manual: remotos corretos, branch publicada e PR com a receita para a `main` do original |
