# GitCourse · aula prática de Git

Em três horas, você vai criar um livro de receitas, registrar mudanças, trabalhar em branches e resolver conflitos. O professor conduz a aula **online ou presencialmente**. Um único executável traz o editor, o Git Bash, os slides, os repositórios e as soluções. **Os desafios 06, 07 e 16 precisam de internet e de uma conta no GitHub. Os outros 14 funcionam sem internet.**

**A aula já começou?** Na lista de módulos, clique no número anunciado e depois em **Desafio →**. Se for seu primeiro acesso, faça o **00** antes do primeiro commit.

[Como instalar](docs/instalacao.md) · [Guia do professor](docs/guia-do-professor.md) · [Cronograma](docs/ementa.md) · [Desenvolvimento](#desenvolvimento)

## Antes da aula

1. Em um computador com **Windows 10 ou 11 de 64 bits**, **2 GB livres** no disco C: e pelo menos 4 GB de memória (8 GB recomendados), baixe o `GitCourse-<versão>-win-x64.exe` pelo link do professor ou em [Releases](https://github.com/fsilva-alt/devops-git/releases/latest). Ele já inclui o Git. O botão **Code** deste repositório baixa o código-fonte.
2. Abra o executável de preferência na véspera. A primeira abertura pode levar alguns minutos. O Windows e o antivírus podem pedir confirmação: o [guia de instalação](docs/instalacao.md) mostra como conferir o arquivo e liberar só ele.
3. Em **Antes de começar**, clique em **Copiar** ao lado de `git --version`. Cole no terminal com **Ctrl+V** e pressione **Enter**. Deve aparecer `git version` e um número.
4. Clique em **Conectar GitHub**, entre na sua conta no navegador e autorize o Git Credential Manager. Volte ao curso e confira se aparece seu usuário. Durante a sessão, `git push` e `git pull` usam a conexão HTTPS sem pedir senha.

Para começar, clique em **Abrir desafio 00 →**. O Git do curso guarda o nome e o e-mail só no perfil do aplicativo. Você pode usar um endereço de treino, como `ana@curso.test`.

## Durante a aula

| Quando o professor pedir | O que fazer |
|---|---|
| Acompanhar a explicação | Escolha o cartão em **Módulos**. Se aparecer o desafio, clique em **← Slides**. Use os botões **← Anterior** e **Próximo →**. |
| Praticar | Clique em **Desafio →** para ver todos os passos e em **← Slides** para voltar aos slides. |
| Editar | Use a aba do arquivo ou a lista **Arquivos**. **Ctrl+N** cria um arquivo. O editor salva enquanto você digita. |
| Rodar um comando | Clique em **Copiar**, cole no terminal com **Ctrl+V** e pressione **Enter**. Se digitar, omita o `$`. |
| Conferir | Clique em **Verificar** ou pressione **Ctrl+Alt+Enter**. Use **Mostrar dica** para o ponto que falta. **Ver solução** mostra a resposta completa. |
| Sinalizar | Escreva **03 OK** no chat ou levante a mão. Para pedir ajuda, informe o número, o passo e a mensagem, por exemplo **03 · passo 2 · arquivo não encontrado**. |

## Se você se perder

- **Cheguei atrasado ou a turma avançou.** Clique no número da turma na lista de módulos. O número do desafio aparece no cartão. O **07** continua o **06**. Depois do **00**, os demais podem ser feitos separadamente.
- **Fechei a janela.** Abra o mesmo executável na mesma conta do Windows. O curso retoma os slides ou o desafio que estava na tela. Se já iniciou o repositório, use `git status` para ver onde parou.
- **Fechei o terminal.** Clique em **Terminal** no canto inferior direito. Se o terminal estava só escondido, o comando em andamento continua lá.
- **A lista de módulos sumiu.** Clique em **Mostrar módulos** no canto superior esquerdo.
- **Mudei de pasta.** Em **Ajuda → Terminal e painéis**, clique em **Novo terminal na pasta certa**.
- **Preciso refazer.** Use **Recomeçar** no desafio. O aplicativo guarda uma cópia antes de recriar a pasta do desafio. **06 e 07 recomeçam juntos**. Para o 00, repita o comando que precisa corrigir.

## Sequência da aula

| # | Desafio | Tema |
|---|---|---|
| [00](chapters/01-abertura/02-configure-sua-identidade.md) | Configure sua identidade | `git config` |
| [01](chapters/02-fundamentos/01-meu-primeiro-repositorio.md) | Meu primeiro repositório | `init`, `status`, `add`, `commit` |
| [02](chapters/03-registrando-mudancas/01-registrando-mudancas.md) | Registrando mudanças | `diff`, `diff --staged`, `log` |
| [03](chapters/04-branches/01-branch-de-funcionalidade.md) | Branch de funcionalidade | `switch -c`, merge fast-forward |
| [04](chapters/04-branches/02-caminhos-que-divergem.md) | Caminhos que divergem | merge de três vias, `branch -d` |
| [05](chapters/05-conflitos/01-resolva-o-conflito.md) | Resolva o conflito | marcadores, `merge --abort` |
| [06](chapters/06-pull-requests/01-publique-no-github.md) | Seu primeiro push | `remote add`, `push -u` para o GitHub |
| [07](chapters/06-pull-requests/02-seu-primeiro-pull-request.md) | Seu primeiro pull request | branch, revisão, merge no remoto, `pull` |
| [08](chapters/07-staging-seletivo/01-commit-cirurgico.md) | Commit cirúrgico | staging seletivo, `add -p` |
| [09](chapters/07-staging-seletivo/02-ignorando-o-que-nao-importa.md) | Ignorando o que não importa ⏱ | `.gitignore`, `check-ignore`, `rm --cached` |
| [10](chapters/08-historico/01-detetive-do-historico.md) | Detetive do histórico | `log`, `show`, `blame`, `log -S` |
| [11](chapters/09-desfazendo/01-desfazendo-antes-do-commit.md) | Desfazendo antes do commit | `restore`, `restore --staged` |
| [12](chapters/09-desfazendo/02-desfazendo-depois-do-commit.md) | Desfazendo depois do commit | `commit --amend`, `revert` |
| [13](chapters/10-stash/01-guardando-para-depois.md) | Guardando para depois ⏱ | `stash` |
| [14](chapters/11-remotos/01-o-colega-invisivel.md) | O colega invisível | `push` rejeitado, `pull` |
| [15](chapters/11-remotos/02-conflito-com-o-colega.md) | Conflito com o colega ⏱ | `fetch`, `main..origin/main` |
| [16](chapters/11-remotos/03-contribua-com-um-fork.md) | Contribua com um fork | fork, `clone`, `origin`/`upstream`, PR para o projeto original |

O intervalo vem depois do desafio 07. Os desafios marcados com ⏱ podem ficar para depois da aula.

## Ao final da aula

Nos desafios 06 e 07, você trabalha em um repositório privado na sua conta. No 16, o fork e o pull request são públicos. Confira o conteúdo e o e-mail dos commits antes de publicar. Mostre o link do PR ao professor.

## Salvar, retomar ou começar do zero

Ao fechar, o GitCourse guarda os slides ou o desafio que estava aberto, os arquivos e as verificações. Abra o mesmo executável na mesma conta do Windows para continuar. Em **Ajuda → Onde meu trabalho fica salvo?**, clique em **Abrir pasta dos desafios**.

Cada versão começa com um perfil e uma pasta próprios. Por exemplo, os arquivos da versão 1.3.0 ficam em `%USERPROFILE%\GitCourse\v1.3.0\labs`. Para rever uma aula anterior, abra o executável daquela versão. O login no GitHub vale por até 24 horas e fica salvo nesta versão.

- Para refazer um desafio, clique na seta circular à direita do cartão em **Módulos** e confirme em **Recomeçar**. O curso guarda uma cópia local e preserva as publicações no GitHub.
- Para apagar tudo desta versão, abra **Ajuda → Apagar dados e reiniciar o curso**. Confira o número da versão e confirme em **Apagar e reiniciar**. O aplicativo reabre no início. **Essa opção apaga também as cópias de segurança**, as configurações e a sessão local do GitHub. Se quiser guardar algo, copie os arquivos para outra pasta antes de confirmar.

## Desenvolvimento

O build só precisa do Windows 10/11 e do PowerShell que vem com ele: baixa os componentes fixados em [build/toolchain.lock.json](build/toolchain.lock.json) (conferindo o SHA-256), roda os testes e compila o launcher com o compilador C# do .NET Framework, que faz parte do Windows.

```powershell
powershell -ExecutionPolicy Bypass -File build\build.ps1                # gera dist\GitCourse-<versão>-win-x64.exe
powershell -ExecutionPolicy Bypass -File build\build.ps1 -Stage -Test   # só monta o runtime e testa
powershell -ExecutionPolicy Bypass -File build\dev.ps1                  # abre o app com o conteúdo do repositório
powershell -ExecutionPolicy Bypass -File build\smoke-test.ps1 -Exe dist\GitCourse-1.3.0-win-x64.exe -Restart
```

| Pasta | Conteúdo |
|---|---|
| `chapters/` | slides e enunciados, um arquivo por desafio ([autoria](docs/autoria.md)) |
| `scripts/` | geradores das pastas dos desafios (`labs.sh`) e verificações (`checks.sh`), em bash |
| `docs/gabarito.md` | a resposta de cada desafio (o botão **Ver solução**) |
| `extension/` | a extensão do VSCodium: módulos, slides, grafo, verificação, GitHub |
| `launcher/` | o `GitCourse.exe` |
| `runtime/bin/` | `code`, `gh` e o ajudante de credenciais do terminal do curso |
| `build/` | build, modo de desenvolvimento e teste de fumaça |
| `tests/` | cenários dos desafios (`tests\rodar.ps1`) |

Os testes dos desafios conferem as respostas para desafios vazios, incompletos e resolvidos. Os testes da extensão cobrem os slides de todos os módulos, o grafo, a sessão do GitHub e o broker de credenciais. Para entender como o login funciona, consulte [autenticação no GitHub](docs/autenticacao-github.md).

O CI ([.github/workflows/release-windows.yml](.github/workflows/release-windows.yml)) faz o mesmo build num runner Windows a cada push na `main` e em pull requests (o executável fica como artefato). Para lançar uma versão, publique uma release no GitHub com uma tag como `v1.2.0`: o CI gera o `GitCourse-1.2.0-win-x64.exe` e o `.sha256` e os anexa à release.

## Licença

[MIT](LICENSE). Os componentes de terceiros (VSCodium, Git for Windows, GitHub CLI e bibliotecas JavaScript) mantêm as próprias licenças; os avisos vão em `LICENSES\` dentro do pacote.
