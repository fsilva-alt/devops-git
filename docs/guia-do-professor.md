# Guia do professor

A aula dura três horas, com intervalo depois do 07. Para abrir o roteiro no aplicativo, use **Ajuda → Para quem dá a aula**. O [cronograma](ementa.md) traz os horários de cada atividade.

## Antes da aula

Distribua o executável pelo canal da turma ou copie o arquivo para os computadores. Mande junto, com antecedência, o [guia de instalação](instalacao.md): o executável não é assinado, e o Windows e o antivírus pedem confirmação. Em computadores da escola ou da empresa, combine com a equipe de TI antes da aula. Cada aluno usa a própria conta do Windows. O Git, os exemplos, os repositórios e as soluções já vêm no pacote. Os desafios 06, 07 e 16 exigem internet e uma conta no GitHub. Se a rede cair, avance para os desafios que funcionam sem internet e retome os três depois.

> Abra o GitCourse antes da aula em um computador com Windows 10 ou 11 de 64 bits, 2 GB livres no disco C: e pelo menos 4 GB de memória (8 GB recomendados). A primeira abertura pode levar alguns minutos. Clique em **Copiar** ao lado de `git --version`, cole no terminal com **Ctrl+V** e pressione **Enter**. Em **Antes de começar**, clique em **Conectar GitHub**, autorize no navegador e confira o nome da conta no curso. Se o Windows ou o antivírus bloquear o programa, siga o [guia de instalação](instalacao.md).

Teste a projeção ou o compartilhamento da janela. Ajuste o zoom com **Ctrl++** e **Ctrl+−**. Em telas pequenas, **Ctrl+Alt+G** oculta o grafo. Use um nome de demonstração e um e-mail como `ana@curso.test`.

## Como conduzir os desafios

1. Nos primeiros dez minutos, teste o terminal e faça o **00** com a turma. Mostre como copiar e colar um comando por vez e esperar o próximo `$`.
2. Nos **Slides**, explique o conceito e peça uma previsão. Por exemplo, “Depois do `git add`, o que vai aparecer em `git diff`?”
3. Anuncie o número do desafio e a hora de voltar. “Vamos ao 03. Façam dois commits na branch de sobremesas. Voltamos em cinco minutos.” Na lista, clique em **03** e depois em **Desafio →**.
4. Projete o desafio e indique o número do passo. A turma vê a sequência completa. **Verificar** salva os arquivos e aponta o que falta. Use **Mostrar dica** antes de abrir **Ver solução**.
5. Ao final, escolha uma resposta à pergunta do painel para discutir com a turma. Peça que alguém mostre no grafo ou no terminal o que mudou.

**Online**, fixe no chat o número e o horário de volta. Combine mensagens curtas como “03 OK” e “03 ajuda, passo 2”. Peça apenas a mensagem de erro, sem dados pessoais.

**Na sala**, deixe o número no quadro. Peça que levante a mão quem terminou. Se alguém estiver sem computador, forme uma dupla e alterne quem digita a cada desafio.

## Como explicar os remotos

Os desafios 06 e 07 usam um repositório privado na conta do aluno. No 16, a turma abre pull requests públicos em [fsilva-alt/receitas-de-pizza](https://github.com/fsilva-alt/receitas-de-pizza). Para demonstrar o fork, use uma conta diferente da dona do projeto. Os desafios 14 e 15 simulam um colega em repositórios locais.

| Desafio | Demonstração e pergunta |
|---|---|
| 06 | Abra `aprendizados.md` e confira `git remote -v`. Onde fica o repositório que recebeu os commits? |
| 07 | No passo 3, mostre a aba **Files changed** do pull request antes de aceitar a proposta. Compare o grafo antes e depois de `git pull`. Qual das duas branches mudou primeiro? |
| 14 e 15 | Clique em **Simular o colega** no passo 2. Por que o primeiro push do 14 falha? Qual linha causou o conflito no 15? |
| 16 | Mostre a diferença entre o projeto da turma e o fork. Peça que cada aluno explique o destino do push e o da proposta. A atividade termina com a proposta em revisão. |

O 07 usa a pasta do 06. Os demais desafios podem ser feitos em qualquer ordem depois do 00. Se faltar tempo, deixe **09, 13 e 15** para depois. Juntos, eles ocupam 17 minutos.

## Quando alguém precisa de ajuda

| O que aconteceu | Como retomar |
|---|---|
| Chegou no meio da aula | Faça o 00 e clique no número da turma em **Módulos**. Se a turma estiver no 07, faça o 06 antes ou acompanhe uma dupla até o intervalo. |
| O terminal sumiu | Clique em **Terminal** no canto inferior direito. |
| A lista de módulos sumiu | Clique em **Mostrar módulos** no canto superior esquerdo. |
| O terminal está na pasta errada | Use **Ajuda → Terminal e painéis → Novo terminal na pasta certa**. |
| Fechou o aplicativo | Reabra o mesmo arquivo na mesma conta. O curso volta ao desafio aberto. Confira `git status` antes de repetir um comando. |
| O comando terminou sem resposta | Se o `$` voltou, o terminal está livre. Confira o resultado com `git status`. No 00, consulte o nome e o e-mail no último passo. |
| Apareceu `Author identity unknown` | Faça o 00, clique em **Verificar** e volte ao desafio anterior. |
| O Git está esperando uma mensagem | Clique em **Usar esta mensagem** no aviso ou feche a aba `MERGE_MSG` ou `COMMIT_EDITMSG` no **×**. |
| Houve conflito ou rejeição | Os conflitos de 05 e 15 e o primeiro push rejeitado de 14 fazem parte da aula. Siga o próximo passo. |
| O 07 ainda mostra a versão antiga | Confira se a proposta foi aceita. Volte à `main` e rode `git pull` antes de apagar a branch. |
| A proposta ficou desatualizada | Publique o commit novo com `git push`. Confira o pull request no GitHub. |
| O clone do 16 diz que a pasta já tem arquivos | Se `mucarela.md` já estiver lá, confira `git remote -v` e continue no passo 3. |
| Precisa refazer | **Recomeçar** guarda uma cópia e recria a pasta do desafio. **06 e 07 recomeçam juntos**. No 00, basta repetir a configuração. |

Se o problema continuar, abra **Módulos → ⋯ → Diagnóstico do curso**. Confira o relatório em particular com o aluno.

## Encerramento

Peça que os alunos mostrem a receita e o resultado de **Verificar** na própria tela. No 16, a turma pode revisar as receitas em duplas. Quem terminou pode explicar como faria para publicar outra versão.

Cada versão guarda o progresso e o trabalho em pastas próprias. Na versão 1.2.0, por exemplo, a pasta dos desafios é `%USERPROFILE%\GitCourse\v1.2.0\labs`. As cinco cópias mais recentes de cada pasta ficam em `%LOCALAPPDATA%\GitCourse\v1.2.0\backups`. Para continuar uma aula, distribua a mesma versão.

## Preparar um computador para outra turma

Use **Ajuda → Apagar dados e reiniciar o curso** apenas se a turma anterior já tiver guardado os arquivos que deseja manter. A confirmação mostra o número da versão. **Apagar e reiniciar** remove a pasta dos desafios, as cópias de segurança, o progresso, a configuração do editor, a identidade do Git e a conexão local com o GitHub. O curso abre novamente em **Antes de começar**. O programa preserva as outras versões e os projetos no site do GitHub.

Para rever os slides e os desafios sem perder o progresso, feche o aplicativo normalmente e reabra o mesmo executável.
