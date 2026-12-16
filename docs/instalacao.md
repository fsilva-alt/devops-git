# Como baixar e instalar o GitCourse

O GitCourse é um único arquivo `.exe` que traz o editor, o Git Bash, os slides e os desafios. Ele não usa instalador, não pede senha de administrador e não mexe no registro do Windows. Na primeira vez que você abre, ele prepara o curso numa pasta só sua.

**Faça tudo isto na véspera da aula.** O download tem cerca de 390 MB, e o Windows e o antivírus podem pedir confirmações que levam alguns minutos para resolver.

## Requisitos

| Item | Mínimo | Recomendado |
|---|---|---|
| Sistema | Windows 10 ou 11 de 64 bits, fora do **modo S** | Windows 11 com as atualizações em dia |
| Processador | Intel ou AMD de 64 bits (x64), 2 núcleos | 4 núcleos ou mais |
| Memória (RAM) | 4 GB, com os outros programas fechados | 8 GB, principalmente em aula online com videochamada no mesmo computador |
| Disco | 2 GB livres no disco **C:** | 4 GB livres, em SSD |
| Tela | 1366 × 768 | 1920 × 1080, ou um segundo monitor na aula online |
| Internet | Para baixar o arquivo e nos desafios 06, 07 e 16 | Conexão estável durante a aula |
| Contas | Sua própria conta do Windows (não precisa ser administrador) e, para os desafios 06, 07 e 16, uma conta no GitHub com o e-mail confirmado | Uma conta do Windows para cada aluno |

Computadores com processador ARM (Snapdragon, por exemplo) não foram testados.

### De onde vêm esses números

**Disco.** O espaço é ocupado em três partes:

| O quê | Tamanho | Onde fica |
|---|---|---|
| O executável baixado | cerca de 390 MB | onde o navegador salvou, em geral **Downloads** |
| O curso preparado na primeira abertura | cerca de 1,1 GB em 12.659 arquivos | `%LOCALAPPDATA%\GitCourse\packages\<versão>` |
| Seu perfil, seu progresso e seus desafios | cerca de 25 MB no começo, crescendo pouco | `%LOCALAPPDATA%\GitCourse\v<versão>` e `%USERPROFILE%\GitCourse\v<versão>` |

O total fica perto de 1,5 GB. Na primeira abertura, o GitCourse confere se há pelo menos 1,2 GB livres no disco C: e não continua se faltar espaço. Cada versão nova do curso ocupa mais 1,1 GB, porque a anterior não é apagada sozinha (veja [Liberar espaço e remover o curso](#liberar-espaço-e-remover-o-curso)).

**Memória.** Com o curso aberto (slides, grafo e terminal), medimos cerca de 1,1 GB de memória em uso, com picos maiores enquanto ele abre. O Windows sozinho costuma ocupar de 2 a 3 GB. O navegador e a videochamada ocupam mais. Com 4 GB, o computador fica no limite: feche os outros programas enquanto usa o curso.

**Processador e disco.** Na primeira abertura, o GitCourse confere e descompacta 12 mil arquivos. Com SSD, isso costuma levar menos de um minuto. Com disco rígido (HD), computador antigo ou antivírus analisando cada arquivo, pode levar vários minutos.

### Como conferir o seu computador

Abra **Configurações → Sistema → Sobre**:

- Em **Tipo de sistema**, deve aparecer *Sistema operacional de 64 bits, processador baseado em x64*.
- Em **RAM instalada**, veja a memória.
- Em **Especificações do Windows → Edição**, confira se aparece *modo S*. Se aparecer, o Windows só aceita programas da Microsoft Store. Para sair do modo S, procure **Sair do modo S** na Microsoft Store. É gratuito, mas não dá para voltar ao modo S depois. Se o computador não é seu, peça a quem cuida dele.

Para ver o espaço livre, abra o **Explorador de Arquivos → Este Computador** e olhe o **Disco Local (C:)**.

Se preferir, cole este comando no **PowerShell** (menu Iniciar → digite *PowerShell*) e pressione **Enter**. Ele mostra tudo numa linha:

```powershell
$os = Get-CimInstance Win32_OperatingSystem; $c = Get-CimInstance Win32_Processor | Select-Object -First 1; "{0} ({1}) · {2} · {3} núcleos · RAM {4:N0} GB · livre em C: {5:N0} GB" -f $os.Caption, $os.OSArchitecture, $c.Name.Trim(), $c.NumberOfCores, ($os.TotalVisibleMemorySize/1MB), ((Get-PSDrive C).Free/1GB)
```

## Antes de baixar

1. Libere espaço no disco C:, se for preciso. **Configurações → Sistema → Armazenamento** mostra o que ocupa mais espaço.
2. Crie uma conta no [GitHub](https://github.com) e confirme o e-mail. Tenha o celular por perto: o GitHub pode pedir um código de verificação no login.
3. Se o computador é da escola ou da empresa, avise a equipe de TI antes. Muitas vezes eles bloqueiam programas baixados da internet (veja [Para o professor e a equipe de TI](#para-o-professor-e-a-equipe-de-ti)).

## 1. Baixe o executável

1. Abra a página da versão mais recente: <https://github.com/fsilva-alt/devops-git/releases/latest>. Se o professor mandou outro link, use o dele.
2. Em **Assets**, clique em **GitCourse-1.3.0-win-x64.exe**. O número muda a cada versão. Não use os arquivos *Source code*: eles trazem o código-fonte, não o curso.
3. Clique também em **GitCourse-1.3.0-win-x64.exe.sha256**. Esse arquivo pequeno serve para conferir o download no próximo passo.

Se o navegador disser que o arquivo **não é baixado com frequência** ou que pode ser perigoso, veja [Se o Windows ou o antivírus bloquear](#se-o-windows-ou-o-antivírus-bloquear).

## 2. Confira o arquivo

Como o GitCourse ainda não tem assinatura digital, o Windows vai pedir que você confie nele. Antes de confiar, confira se o arquivo é exatamente o que o professor publicou. Abra o **PowerShell** e cole estas duas linhas:

```powershell
$exe = "$env:USERPROFILE\Downloads\GitCourse-1.3.0-win-x64.exe"
(Get-FileHash $exe).Hash.ToLower() -eq (Get-Content "$exe.sha256").Split(' ')[0]
```

- **True**: o arquivo está íntegro. Siga para o passo 3.
- **False**: o arquivo veio incompleto ou foi alterado. Apague os dois arquivos e baixe de novo. Se continuar **False**, não abra o executável e avise o professor.
- **Erro dizendo que não encontrou o arquivo**: troque o número da versão ou a pasta na primeira linha pelos do seu download.

## 3. Abra o curso pela primeira vez

1. Na pasta **Downloads**, dê dois cliques em **GitCourse-1.3.0-win-x64.exe**.
2. Se aparecer **O Windows protegeu o computador**, clique em **Mais informações** e depois em **Executar assim mesmo**. O fornecedor aparece como *Fornecedor desconhecido* porque o arquivo não é assinado.
3. Aparece a janela **Curso de Git** com a mensagem *Preparando o curso (só na primeira vez)…*. Espere até ela fechar sozinha. Não feche essa janela nem desligue o computador.
4. O editor abre em **Antes de começar**. Siga o [passo a passo do README](https://github.com/fsilva-alt/devops-git#antes-da-aula): teste o `git --version` e clique em **Conectar GitHub**.

**Guarde o executável.** O GitCourse não cria atalho no menu Iniciar: para abrir de novo, você abre o mesmo arquivo. Para ter um atalho, clique com o botão direito no arquivo, escolha **Mostrar mais opções → Enviar para → Área de trabalho (criar atalho)**. Se você apagar o executável, seus desafios continuam salvos, mas você vai precisar baixá-lo de novo para abrir o curso.

## Se o Windows ou o antivírus bloquear

O GitCourse ainda não é assinado digitalmente. Por isso o Windows e alguns antivírus o tratam como um programa desconhecido. Isso não quer dizer que ele tem vírus, mas também não prova nada: **confira o arquivo (passo 2) antes de liberar** e libere só este arquivo. **Nunca desligue o antivírus inteiro.**

### O navegador não deixa baixar

- **Microsoft Edge:** na lista de downloads, passe o mouse sobre o arquivo, clique em **⋯ → Manter**. Na janela seguinte, clique em **Mostrar mais → Manter mesmo assim**.
- **Google Chrome:** abra os downloads (**Ctrl+J**) e escolha a opção de baixar ou manter o arquivo mesmo assim.

### "O Windows protegeu o computador"

É o Microsoft Defender SmartScreen. Clique em **Mais informações** e depois em **Executar assim mesmo**. Se o botão **Executar assim mesmo** não aparecer, a regra veio da escola ou da empresa: fale com a equipe de TI.

### O Controle de Aplicativo Inteligente bloqueou o programa

Alguns computadores com Windows 11 têm o **Controle de Aplicativo Inteligente** ligado. Ele bloqueia programas sem assinatura e não tem botão para executar assim mesmo, nem lista de exceções.

- Use outro computador ou combine com o professor.
- Desligar o controle (**Segurança do Windows → Controle de aplicativos e do navegador → Configurações do Controle de Aplicativo Inteligente → Desativado**) vale para todos os programas. Em muitas versões do Windows 11, não dá para ligar de novo sem reinstalar o Windows. Só faça isso se o computador for seu e você entender a troca.

### O Microsoft Defender apagou o arquivo ou parte do curso

Os sinais são: o executável some da pasta **Downloads**, aparece o aviso **Ameaças encontradas**, ou o curso mostra *Não consegui abrir o curso*.

1. Confira o arquivo (passo 2). Se der **False**, não restaure: baixe de novo.
2. Abra **Segurança do Windows → Proteção contra vírus e ameaças → Histórico de proteção**.
3. Clique no item do GitCourse e escolha **Ações → Restaurar** ou **Permitir no dispositivo**.
4. Se o arquivo removido estava dentro de `%LOCALAPPDATA%\GitCourse`, prepare o curso de novo com o comando de [Se o curso não abrir](#se-o-curso-não-abrir).

Se o Defender continuar removendo arquivos, uma exceção resolve: **Proteção contra vírus e ameaças → Gerenciar configurações → Exclusões → Adicionar ou remover exclusões → Adicionar uma exclusão → Pasta**, com as pastas `%LOCALAPPDATA%\GitCourse` e `%USERPROFILE%\GitCourse`. Isso pede senha de administrador. Remova as exceções quando o curso terminar.

### Outro antivírus (Avast, AVG, Norton, McAfee, Kaspersky, Bitdefender…)

- Alguns antivírus seguram o arquivo por alguns minutos para analisá-lo na nuvem. Espere a análise terminar.
- Se o arquivo foi para a **quarentena**, confira-o (passo 2), restaure-o e adicione uma exceção **só para esse arquivo**.
- Se o antivírus continuar apagando arquivos do curso, adicione exceções para as pastas `%LOCALAPPDATA%\GitCourse` e `%USERPROFILE%\GitCourse` e remova-as depois do curso.

O nome das opções muda em cada antivírus. Procure por *quarentena*, *exceções* ou *exclusões*.

### Computador da escola ou da empresa

Mensagens como *Este aplicativo foi bloqueado pelo administrador do sistema* ou *Sua organização usou o Controle de Aplicativos* vêm de regras da instituição. Não tente contornar: peça à equipe de TI e mostre a seção [Para o professor e a equipe de TI](#para-o-professor-e-a-equipe-de-ti).

### A rede bloqueia o GitHub

Se a rede da escola ou da empresa bloqueia o GitHub, os desafios 06, 07 e 16 não funcionam. Os outros 14 funcionam sem internet.

## Se o curso não abrir

| O que aparece | O que fazer |
|---|---|
| *Espaço em disco insuficiente em C:\\: são necessários … MB livres* | Libere espaço no disco C: e abra de novo. Veja também [Liberar espaço](#liberar-espaço-e-remover-o-curso). |
| *O executável está corrompido (hash do pacote não confere)* | O download veio incompleto ou foi alterado. Apague e baixe de novo. |
| *O GitCourse precisa do Windows 10 ou 11 de 64 bits* | Use outro computador. |
| *Não consegui abrir o curso* ou *A preparação do curso falhou* | Em geral o antivírus apagou ou travou um arquivo, ou faltou espaço. Restaure o que foi para a quarentena e prepare o curso de novo com o comando abaixo. |
| A janela *Preparando o curso* fica parada por muito tempo | O antivírus costuma estar analisando os arquivos. Espere. No **Gerenciador de Tarefas** (**Ctrl+Shift+Esc**), o disco deve estar em uso. |
| Nada acontece ao dar dois cliques | Veja se o curso já está aberto na barra de tarefas. Depois confira o **Histórico de proteção** do Defender. |
| O curso abre, mas fica lento | Feche o navegador, a videochamada e outros programas que não estiver usando. Veja os [requisitos](#requisitos). |

Para preparar o curso de novo, cole no PowerShell (troque a versão ou a pasta se o seu arquivo for outro):

```powershell
& "$env:USERPROFILE\Downloads\GitCourse-1.3.0-win-x64.exe" --reset-runtime
```

Esse comando descompacta o curso outra vez e **mantém seus desafios e seu progresso**.

Se o problema continuar, mostre ao professor a mensagem de erro e o arquivo `%LOCALAPPDATA%\GitCourse\v1.3.0\logs\launcher.log`.

## Liberar espaço e remover o curso

Para abrir uma das pastas abaixo, cole o caminho na barra de endereço do **Explorador de Arquivos** e pressione **Enter**. Feche o curso antes de apagar qualquer coisa.

| Pasta | O que guarda | Pode apagar? |
|---|---|---|
| `%LOCALAPPDATA%\GitCourse\packages\<versão>` | o curso preparado, cerca de 1,1 GB por versão | Sim, para versões que você não usa mais. Se abrir aquela versão de novo, ela é preparada outra vez. |
| `%LOCALAPPDATA%\GitCourse\v<versão>` | configurações, progresso, cópias de segurança e a conexão com o GitHub | Só se não precisar mais do progresso daquela versão |
| `%USERPROFILE%\GitCourse\v<versão>` | a pasta dos seus desafios | Só depois de copiar o que quiser guardar |

Para remover o curso inteiro, apague os executáveis baixados e as pastas `%LOCALAPPDATA%\GitCourse` e `%USERPROFILE%\GitCourse`. **Isso apaga todo o seu trabalho, de todas as versões.** Seus repositórios no site do GitHub continuam lá.

## Para o professor e a equipe de TI

- **Distribuição.** Mande o link <https://github.com/fsilva-alt/devops-git/releases/latest> e este guia com antecedência. Publique também o SHA-256 do executável no canal da turma: é o conteúdo do arquivo `.sha256` da release.
- **Assinatura.** Os executáveis das releases ainda não são assinados, por isso aparece *Fornecedor desconhecido* e o Controle de Aplicativo Inteligente pode bloqueá-lo. O workflow de release assina o executável com um certificado em arquivo `.pfx` (segredos `SIGN_PFX_BASE64` e `SIGN_PASSWORD`). Certificados de assinatura emitidos hoje guardam a chave num token ou num serviço na nuvem, então o workflow precisa ser adaptado ao serviço escolhido. Com a assinatura, o Windows mostra o nome do autor, mas o aviso do SmartScreen pode continuar até o arquivo ganhar reputação. Isso não foi testado com o Controle de Aplicativo Inteligente: o editor (`VSCodium.exe`) e o `bash.exe` empacotados também não são assinados pelos autores.
- **Sem instalação.** O GitCourse roda com a conta do aluno, sem direitos de administrador, sem serviços e sem chaves de registro. Cada conta do Windows tem o próprio curso e o próprio progresso.
- **Programas que precisam rodar.** O executável baixado e os 354 executáveis em `%LOCALAPPDATA%\GitCourse\packages\<versão>\`: o editor em `editor\VSCodium.exe`, o Git em `tools\git\` (principalmente `usr\bin`, `ucrt64\bin` e `cmd`) e o GitHub CLI em `tools\gh\`. O `git.exe` e o `gh.exe` vêm assinados pelos autores. O executável do curso, o `VSCodium.exe` e o `bash.exe` não são assinados. Regras de AppLocker ou de Controle de Aplicativos precisam liberar essa pasta por caminho, ou o executável por hash.
- **Regra de redução da superfície de ataque.** A regra *Bloquear a execução de arquivos executáveis, a menos que atendam a um critério de prevalência, idade ou lista confiável* (*Block executable files from running unless they meet a prevalence, age, or trusted list criterion*) bloqueia o GitCourse. Crie uma exceção para o executável e para a pasta `packages`.
- **Rede.** Os desafios 06, 07 e 16 usam HTTPS (porta 443) para `github.com` e `api.github.com`. O aluno autoriza o acesso no navegador, em `github.com`. Proxies que inspecionam TLS costumam quebrar o `git push`. O curso também abre um serviço em `127.0.0.1`, que não precisa de regra no firewall.
- **Antivírus.** Se precisar de exceção, use as pastas `%LOCALAPPDATA%\GitCourse` e `%USERPROFILE%\GitCourse`. A análise em tempo real de cada comando do Git Bash também deixa o terminal mais lento.
