# Curso de Git no GitHub Codespaces

Curso de Git para iniciantes, com 3 horas de aula ao vivo pelo Zoom e prática no Codespace individual de cada pessoa. Você faz os exercícios pelo navegador, sem instalar nada no computador.

> **Para alunos:** comece pela seção [Antes da aula](#antes-da-aula). No dia do curso, siga a [Sequência da aula](#sequência-da-aula).
> **Para professores e monitores:** consulte o [guia do professor](docs/guia-do-professor.md).

## O que você vai aprender

- as três áreas do Git: diretório de trabalho, staging area e repositório;
- fazer commits pequenos, com mensagens claras;
- trabalhar com branches, fazer merge e resolver conflitos;
- publicar um repositório no GitHub e abrir um pull request;
- investigar o histórico: quem mudou o quê, quando e por quê;
- desfazer mudanças com segurança, antes e depois do commit;
- sincronizar com um remoto que outras pessoas também atualizam;
- fazer um fork, cloná-lo e contribuir com o projeto original por pull request.

A ementa completa, com cronograma, está em [docs/ementa.md](docs/ementa.md).

## Antes da aula

Prepare o ambiente **pelo menos um dia antes** para ter tempo de resolver eventuais problemas de acesso.

1. Tenha uma conta no [GitHub](https://github.com) e esteja logado.
2. Crie um Codespace em branco: acesse [github.com/codespaces](https://github.com/codespaces) e clique em **New codespace** com o template **Blank**, ou vá direto em [codespaces/new](https://github.com/codespaces/new). A primeira criação leva de 1 a 3 minutos.
3. Quando o VS Code abrir no navegador, cole no terminal e pressione Enter:

   ```bash
   sh -c "$(curl -fsSL https://raw.githubusercontent.com/fsilva-alt/devops-git/main/install.sh)"
   ```

   O instalador baixa o curso para `~/devops-git`, monta os laboratórios em `~/labs` e prepara a autenticação para publicar nos desafios 6, 7 e 16. Se ainda não houver um login válido salvo, ele mostra um código e abre o navegador: autorize o **GitHub CLI com a conta que usará no curso**. Se o navegador não abrir, acesse `https://github.com/login/device` e informe o código exibido. Ao terminar, aparece **"Curso de Git instalado com sucesso!"**.

   Se o login for interrompido, rode o instalador novamente; ele preserva seus laboratórios e reutiliza um login salvo válido.

4. Abra um terminal novo (ou rode `source ~/.bashrc` no bash / `source ~/.zshrc` no zsh) para carregar os comandos e a autenticação. No Codespaces, o bloco do curso nesses arquivos remove `GH_TOKEN` e `GITHUB_TOKEN` do terminal, permitindo usar o login salvo em vez do token automático limitado. Teste:

   ```bash
   check.sh 00
   ```

   O comando pode avisar que faltam seu nome e e-mail. Nesse caso, a verificação está funcionando; você vai configurar esses dados na aula.

5. Pare o Codespace para poupar as horas de uso da sua franquia gratuita: em [github.com/codespaces](https://github.com/codespaces), **⋯ → Stop codespace**. No dia da aula, abra-o novamente; os arquivos continuam salvos.

## Como o ambiente funciona

| Caminho | Conteúdo |
|---|---|
| `~/devops-git/` | Este repositório: enunciados, scripts e documentos |
| `~/devops-git/exercises/NN-nome/README.md` | O enunciado de cada desafio |
| `~/labs/NN-nome/` | Um repositório Git independente para cada desafio de 1 a 15 (o 7 continua na pasta do 6) |
| `~/labs/16-contribua-com-um-fork/` | Clone do seu fork, criado por você no desafio 16 |

Comandos disponíveis no terminal:

| Comando | Função |
|---|---|
| `check.sh NN` | Verifica os desafios 00 a 15 e responde ✅ ou uma dica |
| `reset.sh NN` | Recria um laboratório de 01 a 15 do zero e apaga o trabalho feito **apenas nesse laboratório**; para recomeçar o 07, use `reset.sh 06` |
| `colega.sh NN` | Simula um colega publicando no remoto (desafios 14 e 15) |
| `setup.sh` | Gera os laboratórios que ainda não existem; o instalador já rodou isso |

Dentro da pasta de um laboratório gerado pelo instalador, `check.sh` e `reset.sh` funcionam sem o número. A exceção é o desafio 7, feito na pasta do 6: use `check.sh 07`. O desafio 16 tem verificação manual pelo PR no GitHub. Para ler um enunciado no editor: `code ~/devops-git/exercises/10-detetive-do-historico/README.md`.

## Sequência da aula

| # | Desafio | Tema |
|---|---|---|
| [0](exercises/00-configure-sua-identidade/README.md) | Configure sua identidade | `git config` |
| [1](exercises/01-meu-primeiro-repositorio/README.md) | Meu primeiro repositório | `init`, `status`, `add`, `commit` |
| [2](exercises/02-registrando-mudancas/README.md) | Registrando mudanças | `diff`, `diff --staged`, `log` |
| [3](exercises/03-branch-de-funcionalidade/README.md) | Branch de funcionalidade | `switch -c`, merge fast-forward |
| [4](exercises/04-caminhos-que-divergem/README.md) | Caminhos que divergem | merge de três vias, `branch -d` |
| [5](exercises/05-resolva-o-conflito/README.md) | Resolva o conflito | marcadores, `merge --abort` |
| [6](exercises/06-publique-no-github/README.md) | Publique no GitHub | `remote add`, `push -u` para o GitHub |
| [7](exercises/07-seu-primeiro-pull-request/README.md) | Seu primeiro pull request | branch, PR, merge na web, `pull` |
| [8](exercises/08-commit-cirurgico/README.md) | Commit cirúrgico | staging seletivo, `add -p` |
| [9](exercises/09-ignorando-o-que-nao-importa/README.md) | Ignorando o que não importa ⏱ | `.gitignore`, `check-ignore`, `rm --cached` |
| [10](exercises/10-detetive-do-historico/README.md) | Detetive do histórico | `log`, `show`, `blame`, `log -S` |
| [11](exercises/11-desfazendo-antes-do-commit/README.md) | Desfazendo antes do commit | `restore`, `restore --staged` |
| [12](exercises/12-desfazendo-depois-do-commit/README.md) | Desfazendo depois do commit | `commit --amend`, `revert` |
| [13](exercises/13-guardando-para-depois/README.md) | Guardando para depois ⏱ | `stash` |
| [14](exercises/14-o-colega-invisivel/README.md) | O colega invisível | `push` rejeitado, `pull` |
| [15](exercises/15-conflito-com-o-colega/README.md) | Conflito com o colega ⏱ | `fetch`, `main..origin/main` |
| [16](exercises/16-contribua-com-um-fork/README.md) | Contribua com um fork | fork, `clone`, `origin`/`upstream`, PR para o projeto original |

O intervalo acontece depois do desafio 7. ⏱ indica os desafios que podem ficar como tarefa para depois da aula, caso haja atraso.

## Ao final da aula

1. Confira que seu trabalho está publicado: `check.sh 06` e `check.sh 07`. No desafio 16, compartilhe o link do PR em `fsilva-alt/receitas-de-pizza` com o professor ou monitor.
2. **Pare ou exclua o Codespace.** Um Codespace parado continua ocupando armazenamento da franquia gratuita; um excluído não. Os laboratórios são descartáveis: o instalador recria tudo em outro Codespace a qualquer momento.
3. O repositório `livro-de-receitas` que você publicou no desafio 6 continua na sua conta do GitHub, com o `aprendizados.md`, para revisar depois.

## Para desenvolver o curso

Os laboratórios são gerados por `scripts/labs.sh` e verificados por `scripts/checks.sh`. A suíte de testes em `tests/` roda em um container Ubuntu limpo e precisa de Docker. Ela executa o `install.sh` como um aluno faria, simula o GitHub CLI para testar login, reutilização de credenciais e novos terminais sem acessar contas reais, e confere, para os desafios 0 a 15, se `check.sh` reprova o estado vazio, dá a dica correspondente a cada resposta errada e aprova a solução do gabarito. O desafio 16 é conferido manualmente no GitHub. Para rodar:

```bash
tests/rodar.sh
```

Em instalações automatizadas para testes locais, `CURSO_AUTH_GITHUB=0` pula a autenticação e dispensa o `gh`. Na instalação normal, o GitHub CLI é obrigatório (já vem no Codespaces); um primeiro login precisa de terminal interativo.

## Licença

[MIT](LICENSE).
