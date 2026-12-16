# Arquitetura do GitCourse

Um IDE de ensino de Git para Windows: o VSCodium completo, com o Git Bash e o GitHub CLI empacotados, e uma extensão que transforma o editor no curso. Tudo cabe num único `GitCourse.exe`, sem instalação nem direitos de administrador.

```text
GitCourse.exe  (C#, .NET Framework 4.x do Windows)
  │  extrai o pacote embutido (zip) na primeira abertura, com trava, verificação de SHA-256,
  │  rejeição de caminhos fora do destino e renomeação atômica
  ▼
%LOCALAPPDATA%\GitCourse\packages\<versão>\          substituível a cada versão
  editor\                    VSCodium (zip oficial, sem pasta data)
    resources\app\extensions\gitcourse\   ← extensão do curso, embutida
  tools\git\                 Portable Git (Git Bash)
  tools\gh\                  GitHub CLI
  tools\bin\                 code, gh, git-credential-gitcourse, gitcourse-broker
  course\                    chapters, scripts, styles, course.yml, gabarito
  profile-defaults\settings.json
%LOCALAPPDATA%\GitCourse\v<versão>\profile\   --user-data-dir, --extensions-dir, gitconfig do curso, gh
%LOCALAPPDATA%\GitCourse\v<versão>\progress\  progress.json
%LOCALAPPDATA%\GitCourse\v<versão>\auth\      session.json (sem segredos), broker
%USERPROFILE%\GitCourse\v<versão>\labs\       arquivos, histórico e remotos locais do aluno
```

## Botões da janela

O botão **Terminal** usa a barra de status do editor. Ele mostra o Git Bash da pasta do desafio do módulo ativo ou cria outro nessa pasta se o anterior foi encerrado. **Mostrar módulos** aparece na barra de título quando a lista fica oculta.

O build incorpora `runtime/workbench.css` ao CSS da cópia do VSCodium incluída no curso. O script confere a integridade do arquivo original e registra o SHA-256 do CSS final no manifesto. Ao atualizar o VSCodium, confira a posição dos dois botões com a barra lateral oculta e com o terminal fechado.

## Dados de cada versão

O launcher usa a versão declarada no pacote para separar os arquivos e as configurações. O mesmo executável reutiliza o perfil, o cofre de credenciais, o histórico do terminal e as pastas de trabalho. Cada lançamento tem uma pasta de programas própria. A opção `--reset-runtime` extrai novamente os programas sem alterar o perfil.

A restauração completa exige confirmação no aplicativo. A extensão encerra a sessão e grava um pedido exclusivo daquela execução. Após a saída do editor, o launcher confere a identificação das pastas, recria o perfil e abre o curso. As pastas de outras versões ficam intactas.

## A extensão

| Arquivo | Papel |
|---|---|
| `extension.js` | ativação: ambiente dos terminais, configurações, broker, views, comandos |
| `src/controller.js` | módulo ativo, modos slides/desafio, Verificar, Ver solução, Recomeçar, colega, GitHub |
| `src/operationTurn.js` | o turno das operações, uma transição de cada vez: guarda o que roda (um módulo abrindo, Verificar, Recomeçar, Simular o colega, Apagar dados e reiniciar, um layout sendo aplicado, a janela fechando) e o módulo "a seguir". Cada ação diz o seu tipo (navegação, operação, layout, terminal, painel, evento do editor, manter aberto, último arquivo) e o turno responde se ela roda agora, espera ou é ignorada; começa e termina as operações e abre o módulo "a seguir". O controller, `extension.js` e a lista de módulos só perguntam a ele; função pura, testada no Node |
| `src/labs.js` | as pastas do desafio: onde fica cada uma; gerar com `setup.sh NN` quando um módulo abre e a pasta falta ou está vazia (a do 16 fica vazia até o clone); recriar em **Recomeçar** (cópia em `backups`, ficam as 5 mais novas de cada pasta; fecha o bash da pasta pelos terminais dos módulos e espera ele sair; `reset.sh NN`); o nome do repositório no GitHub da pasta do desafio 06. Criar ou recriar uma pasta faz recomeçar todos os módulos que a usam (`sharing`: 06 e 07, pela pasta, não pelo número do desafio). Aponta Arquivos, o grafo e o bash para a pasta do módulo ativo num passo só (`follow`), ao abrir um módulo e depois de recriar a pasta dele; o grafo volta a observar uma pasta recriada. Quem chama passa só o módulo. Os scripts passam por `src/shell.js`; as views ficam atrás de uma porta: o grafo e Arquivos no controller, um falso que só registra nos testes |
| `src/course.js`, `src/markdown.js` | leitura dos módulos (`chapters/`), divisão em slides, Markdown no dialeto do coursekit |
| `src/views/moduleCards.js` + `src/views/moduleModel.js` + `media/modules.*` | "Módulos" (webview): chave claro/escuro, progresso, conexão com o GitHub e um cartão por desafio, agrupados por parte |
| `src/theme.js` | chave claro/escuro: troca o tema do editor no perfil do curso; os webviews acompanham |
| `src/views/fileTree.js` | "Arquivos": só a pasta do desafio do módulo ativo, com ícones e decorações do Git, o nome da pasta ao lado do título e, enquanto ela não existe, "Preparando a pasta do desafio…"; o adaptador do VS Code para o que `labs.js` mostra em Arquivos |
| `src/panels/lessonPanel.js` + `media/lesson.*` | slides e painel do desafio (webview): recebe os slides do módulo uma vez e, a cada mudança, a view de `desafioPanel.js`, que só desenha |
| `src/panels/desafioPanel.js` | o painel do desafio: o que o painel de slides e do desafio mostra de um módulo, decidido num lugar só. Recebe o módulo, o progresso dele, a sessão do GitHub, o que está rodando (o turno das operações) e as execuções brutas do `check.sh --json` e do `colega.sh` (a última linha JSON, o tempo esgotado e o stderr são lidos aqui) e devolve a view: o título da aba ("Slides · NN", "Desafio NN" ou "Slides"), a caixa acima dos passos (aviso > solução > "Verificando…" > resultado da verificação), os pontos para ajustar com a dica, os botões que funcionam, os atalhos para o 00 e para o 06 antes do 07, o cartão do GitHub, os valores de SEU-USUARIO e REPO-DO-CURSO e o próximo módulo. Guarda, só nesta sessão e por módulo, a última verificação, a solução aberta e o aviso, com as regras de quando cada um some (Verificar, sair do desafio, **Recomeçar** pelo aviso de `labs.js`); do resultado, o progresso guarda só o que o painel de aprovação mostra. "O GitHub serve para este desafio" é decidido uma vez (`githubFor`) e vale para Verificar, o cartão e os botões dos comandos; testado no Node |
| `src/progress.js` | `progress.json` de cada versão (gravação atômica, com cópia `.bak`) e a regra do desafio verificado (`isVerified`): passou numa verificação e continua verificado até **Recomeçar**. A lista de módulos, o painel e os atalhos de pré-requisito usam só essa regra |
| `media/commandButton.js` | botão ao lado de cada comando: Copiar, ou Conectar GitHub nos comandos de rede quando o desafio usa o GitHub e a conexão não serve (a decisão vem de `desafioPanel.js`); função pura, carregada pelo painel e testada no Node |
| `src/panels/graphPanel.js` + `src/git/*` + `media/graph.*` | grafo vivo: `git log`, raias, status, operações em andamento |
| `src/moduleTerminals.js` | o Git Bash de cada módulo: qual ele usa (um por pasta do desafio; 06 e 07 dividem o mesmo; os módulos sem pasta usam um na pasta dos desafios), onde começa (na pasta do desafio, ou na pasta dos desafios enquanto ela não existe) e quando é trocado (o bash que terminou com erro; o que começou na pasta dos desafios, quando a pasta do desafio passa a existir; **Novo terminal** e **Abrir terminal aqui** trocam só o daquela pasta). Aponta o **+** do painel para onde começa o bash do módulo mostrado e libera a pasta antes de **Recomeçar** (`release`: fecha o bash dela e espera ele sair). Quem chama passa só o módulo. As chamadas ao VS Code ficam atrás de uma porta: o adaptador de verdade é `src/terminal.js`; os testes usam um adaptador falso que só registra o que aconteceu |
| `src/terminal.js` | o adaptador do VS Code de `moduleTerminals.js`: abre o Git Bash (login shell) com o ambiente do curso, mostra, fecha, avisa quando um terminal fecha e grava a pasta do **+** (`terminal.integrated.cwd`) |
| `src/courseTabs.js` | as abas do curso: os slides, o grafo, os arquivos da pasta do desafio e o gitconfig do curso ficam fixados, sem × (Ctrl+W e o clique do meio não os fecham); as outras abas (a mensagem que o Git espera, o Diagnóstico, as páginas de ajuda, as configurações) têm × e fecham. Fixa um arquivo da pasta do desafio quando a aba dele abre, venha de onde vier (o curso, Arquivos, Novo arquivo, `code` no terminal), fixa os painéis que o layout mostra e fecha todas as abas quando o layout começa do zero (o "Fechar todos" do editor deixa as fixadas abertas). Quando o Git abre a mensagem e espera (`core.editor = code --wait`), traz a aba para frente e mostra o aviso "O Git está esperando a mensagem do merge." (ou "do commit.") com **Usar esta mensagem**, que salva e fecha a aba; a mensagem fica na coluna em que o Git a abriu. Um aviso antigo da mesma mensagem, substituído pelo editor ou respondido tarde, não vale. Enquanto o Git espera, **Verificar**, trocar de módulo e **Recomeçar** não seguem: a mensagem volta para frente com o mesmo aviso. Também diz quais das abas fechadas são arquivos do curso, que o controller reabre. As chamadas ao VS Code ficam atrás de uma porta: o adaptador de verdade é `src/editorTabs.js`; os testes usam um falso que só registra |
| `src/editorTabs.js` | o adaptador do VS Code de `courseTabs.js`: lê as abas, fixa um arquivo pela URI (sem mover o foco) e um painel focando o grupo dele (o editor não dá a URI de um painel), traz uma aba para frente, salva, fecha abas e mostra o aviso da mensagem do Git |
| `src/diagnostics.js` + `src/readOnlyDoc.js` | o Diagnóstico do curso (versões, pastas, configuração do Git, sessão, registro recente, sem segredos), aberto como documento somente leitura `gitcourse:`: o aluno seleciona e copia, fecha sem pergunta de salvar, e abrir de novo gera o relatório na mesma aba |
| `src/auth/session.js`, `src/auth/broker.js` | sessão do GitHub de 24 h e broker local para o Git e o gh |
| `src/settings.js` + `settings/managed.json` | interface enxuta (barra de atividades e minimapa ocultos, botão Terminal no rodapé, × só nas abas que não ficam fixadas) |

### Ao escolher um módulo

Uma troca de cada vez. Um módulo pedido (cartão, **Escolher módulo…**, ou **Próximo**, link entre módulos e **Abrir NN** no painel, mesmo no painel que ainda mostra o módulo anterior) enquanto outro abre ou uma operação roda (Verificar, Recomeçar, Simular o colega, montagem das colunas) fica marcado "a seguir" na lista e abre quando ela termina. O módulo que está abrindo não fica marcado. Vale o último pedido; clicar de novo no módulo ativo cancela o que estava a seguir. Assim a verificação termina na pasta em que começou.

Quem decide é o turno das operações (`src/operationTurn.js`), pelo tipo de cada ação. Só a navegação espera; o resto é ignorado:

- Verificar, Recomeçar, Simular o colega e Apagar dados e reiniciar não rodam enquanto outra coisa roda, nem durante um layout;
- os pedidos de layout (Grafo, slides ↔ desafio, **Restaurar painéis**, posição do grafo) também não; a posição escolhida vale no próximo layout;
- enquanto um módulo abre, **Recomeçar** recria a pasta ou **Apagar dados e reiniciar** fecha o curso, nada abre ou mostra um terminal (botão **Terminal**, **Novo terminal**, **Abrir terminal aqui**): um bash dentro da pasta a seguraria. No fim, **Recomeçar** abre um terminal novo na pasta recriada;
- os slides e os arquivos da pasta do desafio ficam fixados, sem × (`src/courseTabs.js`); se o aluno os fecha pelo menu da aba, eles voltam, exceto logo depois que o próprio curso fechou abas (2,5 s), durante um layout e nessas mesmas três operações;
- com a janela fechando, nada mais roda.

1. gera a pasta do desafio com `setup.sh NN` se ela ainda não existir ou estiver vazia (`src/labs.js`; os desafios 06 e 07 usam a mesma pasta, e gerá-la faz os dois recomeçarem);
2. salva os arquivos do desafio anterior, fecha a solução que o painel mostrava dele (`src/panels/desafioPanel.js`) e registra o módulo ativo em `progress.json` após a troca;
3. aponta "Arquivos", o grafo e o Git Bash para a pasta do desafio num passo só (`labs.follow`), o mesmo que **Recomeçar** usa depois de recriar a pasta do módulo ativo;
4. mostra o Git Bash dessa pasta (`src/moduleTerminals.js`), abrindo um nela na primeira vez, ou na pasta dos desafios enquanto ela não existe (esse é trocado quando ela passa a existir, como um bash que terminou com erro); o do módulo anterior fica escondido, sem ser encerrado, e o **+** do painel abre na mesma pasta. **Recomeçar** fecha o bash da pasta, mesmo escondido, e espera ele sair antes de recriá-la;
5. aplica o layout com `vscode.setEditorLayout`: nos slides, o painel de slides sozinho; no desafio, editor + painel do desafio + grafo (ao lado ou abaixo, conforme `gitcourse.graph.position`);
6. mostra o grafo por padrão só no desafio, e só se o módulo pedir (`graph: true`). O botão do grafo no cabeçalho do painel (**Recolher grafo** / **Mostrar grafo**, ou Ctrl+Alt+G) recolhe ou mostra o grafo; a escolha fica gravada para o módulo e vale também nos slides.

### Verificação

O botão **Verificar** salva os arquivos e roda `check.sh --json NN` no Git Bash empacotado. As verificações são as mesmas do terminal (`scripts/checks.sh`): olham o estado real do repositório (topologia, refs, conteúdo), nunca o histórico de comandos, e podem atualizar referências remotas via `fetch`. O progresso é salvo pela extensão quando o aluno usa **Verificar**. O resultado aparece no painel, com cada problema e a dica correspondente. Passar uma vez torna o desafio verificado até **Recomeçar**; uma falha depois não tira o ✓. Do resultado, o progresso guarda só o que o painel de aprovação mostra, nunca a saída do script, e o painel volta igual ao reabrir o curso.

Quem lê a saída do `check.sh` e decide o que o painel mostra é `src/panels/desafioPanel.js`. Sem a linha JSON, o painel mostra o que o script disse (o stderr sem cores, senão a saída); uma verificação que passa de 90 s aparece como erro. Acima dos passos fica uma caixa só, nesta ordem: o aviso de **Recomeçar** ou de **Simular o colega** (até o aluno fechar), a solução (até **Ocultar solução**, voltar aos slides ou trocar de módulo), "Verificando…" e o resultado da última verificação. **Verificar** limpa o aviso e a solução; **Recomeçar** limpa tudo o que o painel mostrava dos módulos que recomeçam. Nos desafios 06, 07 e 16 sem a conexão com o GitHub, **Verificar** fica desativado (o atalho Ctrl+Alt+Enter avisa), o cartão do GitHub aparece acima dos passos e os comandos de rede pedem **Conectar GitHub**.

### Grafo

`git log --all --date-order` (sem o stash), `for-each-ref` e `status --porcelain=v2`, sempre com `GIT_OPTIONAL_LOCKS=0` para não disputar o `index.lock` com o aluno. O layout em raias (`src/git/lanes.js`) é uma função pura, testada. Atualiza quando um comando termina no terminal (shell integration), quando algo muda na pasta ou no `.git`, quando a janela volta ao foco e após as ações do curso, com debounce. Mostra HEAD, branches, remotos e tags, destaca refs que se moveram e commits novos, e explica o commit clicado (pais, merge, HEAD).

## Decisões em relação ao plano

O plano de implementação foi seguido nos componentes e nos fluxos. Onde a implementação diverge, o motivo foi testado:

| Plano | Implementação | Por quê |
|---|---|---|
| Launcher em Rust | Launcher em **C# 5**, compilado pelo `csc.exe` do .NET Framework 4.x | O compilador e o runtime fazem parte do Windows 10/11: o build não instala nada, e o executável roda sem dependências. Embutir 350 MB como recurso compila em ~1 s e o hash do pacote leva ~0,5 s. |
| Zstandard/LZMA | Deflate (zip) | É o que o .NET Framework lê sem bibliotecas extras; a extração é paralela (até 6 leitores). |
| Extensão em TypeScript | JavaScript com `// @ts-check`, sem etapa de build | A extensão é copiada como está; os testes rodam no Node do próprio VSCodium. |
| Extensão instalada como VSIX no perfil | Extensão **embutida** em `resources/app/extensions` | Carrega sempre, sem passo de instalação, e é atualizada junto com o runtime. |
| Trocar a pasta do workspace a cada módulo | O workspace é a pasta `labs`; as views do curso seguem a pasta do desafio do módulo ativo | Trocar a primeira pasta do workspace reinicia o host de extensões (recarregaria a janela a cada módulo). Assim a troca é instantânea, sem junctions nem pasta "current". |
| Explorer nativo na barra lateral | View "Arquivos" do curso (o Explorer continua no Ctrl+Shift+E) | Views de extensão entram no fim do Explorer; a view própria fica logo abaixo de "Módulos" e mostra só a pasta do desafio do módulo ativo. |
| Validadores declarativos em YAML | Biblioteca de verificações em bash já existente (`checks.sh`), com saída JSON | As verificações e os 100+ cenários de teste já existiam; rodam iguais no botão e no terminal. |
| Pasta dos desafios por versão | `%USERPROFILE%\GitCourse\v<versão>\labs` | Arquivos fora da pasta dos programas, separados por versão. |
| Backend para revogar tokens | Prazo de 24 h aplicado no cliente; backend documentado como próximo passo | Ver [autenticação no GitHub](autenticacao-github.md). |
| neo Git Graph opcional | Não empacotado | O grafo do curso cobre os desafios; empacotar outra extensão exige revisar versão e licença. |

### Isolamento do Git

- `GIT_CONFIG_GLOBAL` aponta para o gitconfig do curso: `git config --global` funciona como ensinado, sem tocar o `~/.gitconfig` do computador.
- `GIT_CONFIG_NOSYSTEM=1` ignora o gitconfig do Portable Git, que ligaria o gerenciador de credenciais do Windows; os poucos padrões úteis dele (`core.fscache`, `core.symlinks`, `help.format`) vêm por `GIT_CONFIG_COUNT`, junto com `core.autocrlf=false` (os labs e as verificações usam LF) e o ajudante de credenciais do curso para `https://github.com`. Nenhum valor é vazio, porque o PowerShell e o .NET descartam variáveis vazias.
- O launcher define essas variáveis para o VSCodium inteiro; a extensão as repete para os terminais (`environmentVariableCollection`) e para os scripts.
- `VSCODE_PORTABLE` aponta para o perfil do curso: o `argv.json` e os temporários do editor também ficam lá, e nada é escrito em `~/.vscode-oss`.

## Build e testes

```powershell
powershell -ExecutionPolicy Bypass -File build\build.ps1          # tudo: stage, testes, pacote, exe
powershell -ExecutionPolicy Bypass -File build\build.ps1 -Stage -Test
powershell -ExecutionPolicy Bypass -File build\dev.ps1            # app com o conteúdo do repositório
powershell -ExecutionPolicy Bypass -File build\smoke-test.ps1 -Exe dist\GitCourse-1.0.0-win-x64.exe
```

- `build\toolchain.lock.json` fixa versão, URL e SHA-256 de cada componente; o build recusa um arquivo que não confere.
- `tests\solucoes.sh` (via `tests\rodar.ps1`): 100+ cenários dos desafios, no Git Bash empacotado, em pastas temporárias.
- `extension\test\*.test.js`, no Node do VSCodium (`extension\test\stubs.js` carrega a extensão com o VS Code substituído):
  - `course`, `classroom`: Markdown, slides e comandos de todos os módulos;
  - `lanes`, `graphData`: raias do grafo e leitura de repositórios reais;
  - `session`: sessão do GitHub (prazo de 24 h, reinício, desconexão) e broker;
  - `progress`: progresso salvo e desafio verificado;
  - `desafioPanel`: o painel do desafio pela interface dele, com o curso de verdade: o título da aba; a saída do `check.sh` (aprovação, pontos para ajustar, "verificado antes", sem linha JSON, tempo esgotado, stderr que não aparece nem fica no progresso) e o painel de aprovação depois de reabrir o curso; a ordem das caixas; Verificar sem o GitHub e os botões enquanto algo roda; o cartão do GitHub; os atalhos de pré-requisito; SEU-USUARIO e REPO-DO-CURSO; **Recomeçar** e passar depois; **Simular o colega**. Também pelo controller, com o painel visível: Verificar, a solução, **Recomeçar** e Verificar no 06 sem e com o GitHub;
  - `moduleModel`, `menus`: cartões e partes da lista de módulos, menus e paleta de comandos;
  - `operationTurn`: o que roda, espera ou é ignorado (a matriz tipo de ação × o que roda, sem VS Code), o módulo "a seguir", e o controller e a lista de módulos passando pelo turno, inclusive **Recomeçar** sem terminal na pasta que está sendo recriada;
  - `moduleTerminals`: o Git Bash de cada módulo pelo adaptador falso (`test/fakeTerminals.js`), sem VS Code: um por pasta do desafio, 06 e 07 juntos, o bash morto e o que começou na pasta dos desafios trocados, **Novo terminal** e **Abrir terminal aqui**, o **+**, liberar a pasta antes de **Recomeçar**; também o adaptador do VS Code e o controller trocando de módulo;
  - `labs`: as pastas do desafio com os scripts substituídos e pastas de verdade numa pasta temporária: gerar (falta, vazia, já existe, a do 16, `setup.sh` falhando), recriar (a cópia e as 5 mais novas, o bash da pasta fechado antes de `reset.sh`, 06 e 07 recomeçando juntos e os outros módulos intactos, `reset.sh` ou a cópia falhando), o mesmo passo de apontar as views ao abrir um módulo e ao recriar a pasta dele, o nome do repositório do 06, e Arquivos com o VS Code substituído;
  - `courseTabs`: quais abas ficam fixadas (slides, grafo, arquivos da pasta do desafio e o gitconfig do curso; a mensagem do Git e os arquivos de `.git` não) e, pelo adaptador falso (`test/fakeTabs.js`), fixar um arquivo ao abrir por qualquer caminho, fixar os painéis do layout, fechar todas as abas, também as fixadas, e o aviso da mensagem do Git (**Usar esta mensagem**, a mensagem fechada no × antes do clique, o aviso substituído pelo do commit seguinte, **Verificar** com o Git esperando) e os arquivos do curso fechados pelo menu da aba, que voltam;
  - `readOnlyDoc`: o Diagnóstico como documento somente leitura, sempre o mesmo, com o texto gerado na hora;
  - `factoryReset`: a confirmação de **Recomeçar** e apagar os dados da versão;
  - `commandButton`: Copiar ou Conectar GitHub ao lado de cada comando, com a decisão do GitHub do painel do desafio;
  - `vocabulario`: o vocabulário do `GLOSSARY.md` nos textos para o aluno e nestes documentos.
- `tests\interface.js`: gera em `build\.stage-ui` páginas do webview com os scripts e estilos do curso e a view do próprio `desafioPanel.js`, para abrir num navegador.
- `build\smoke-test.ps1`: abre o app de verdade num perfil temporário, abre o desafio 03, verifica, mostra a resposta, confere as abas fixadas, o × da mensagem do Git, o Diagnóstico somente leitura e um `git commit -e` no terminal terminando por **Usar esta mensagem**, lê o grafo, confere o broker e o ajudante de credenciais, e fecha.
- `.github/workflows/release-windows.yml`: o mesmo build num runner Windows a cada push na `main` e em pull requests; quando uma release é publicada no GitHub, usa a tag como versão (`v1.2.0` → `1.2.0`) e anexa o executável e o `.sha256` à release.

## Próximos passos

- Assinar o executável (`GITCOURSE_SIGN_PFX`) para evitar o aviso do SmartScreen.
- Backend opcional para revogar tokens no prazo.
- Comparação "esperado × atual" no grafo para alguns desafios.
- Pacote de idioma pt-BR da interface do VSCodium e build ARM64.
