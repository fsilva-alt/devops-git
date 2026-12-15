---
duration: 7
graph: false
---

# Antes de começar

## Teste o terminal

{.lead}
O Git já vem com o curso.

Clique em **Copiar**. No terminal, cole com **Ctrl+V** e pressione **Enter**.

```console
$ git --version
```

Se aparecer **git version** e um número, está tudo pronto.

<div id="github-start" class="github-start" aria-live="polite"></div>

<div class="welcome-actions"><button type="button" class="btn" data-act="first">Abrir desafio 00 →</button></div>

<p class="eyebrow">Introdução</p>

## O que é o Git?

{.lead}
O Git é um sistema de **controle de versão**. Ele registra versões do projeto (*snapshots*), identifica quem fez cada mudança e quando, e permite que várias pessoas trabalhem no mesmo código.

:::card Sem controle de versão
```text
relatorio.docx
relatorio-v2.docx
relatorio-v2-FINAL.docx
relatorio-v2-FINAL-revisado.docx
relatorio-v2-FINAL-revisado-AGORA-VAI.docx
```
:::

:::card Com Git
```console
$ git log --oneline
9f3e1a2 Corrige total da tabela 3
4b8c0d1 Adiciona seção de resultados
1a2b3c4 Cria esqueleto do relatório
```

Cada linha representa um commit, com uma versão do projeto que você pode consultar depois.
:::

:::note
**Distribuído** significa que cada pessoa tem uma cópia completa do histórico na sua máquina e pode continuar trabalhando sem conexão com o servidor.
:::

<p class="eyebrow">Introdução</p>

## Uma breve história

<div class="gwrap" style="margin-bottom:22px"><svg class="graph" role="img" aria-label="Linha do tempo: anos 1990 CVS e Subversion centralizados; 2002 kernel Linux adota BitKeeper; 2005 nasce o Git; 2008 GitHub; hoje padrão da indústria" viewBox="0 0 1000 150" width="1000"><line x1="40" y1="80" x2="960" y2="80" class="e"/><g class="c"><circle cx="110" cy="80" r="14"/><text x="110" y="85" style="font-size:11px">90s</text></g><text class="cap" x="110" y="118">CVS · Subversion</text><text class="cap" x="110" y="134">centralizados</text><g class="c"><circle cx="330" cy="80" r="14"/><text x="330" y="85" style="font-size:11px">02</text></g><text class="cap" x="330" y="118">kernel Linux adota</text><text class="cap" x="330" y="134">o BitKeeper (proprietário)</text><g class="c hi"><circle cx="550" cy="80" r="18"/><text x="550" y="85" style="font-size:12px">05</text></g><text x="550" y="40" style="fill:var(--accent);font-size:15px;font-weight:600;text-anchor:middle">abril de 2005 · nasce o Git</text><text class="cap" x="550" y="120">licença do BitKeeper cai;</text><text class="cap" x="550" y="136">Linus escreve o Git em ~2 semanas</text><g class="c"><circle cx="770" cy="80" r="14"/><text x="770" y="85" style="font-size:11px">08</text></g><text class="cap" x="770" y="118">GitHub</text><text class="cap" x="770" y="134">hospedagem + pull requests</text><g class="c merge"><circle cx="930" cy="80" r="14"/><text x="930" y="85" style="font-size:10px">hoje</text></g><text class="cap" x="930" y="118">padrão de fato</text><text class="cap" x="930" y="134">da indústria</text></svg></div>

::::columns
:::card Kernel Linux com BitKeeper
<p class="up">até 2005</p>

O maior projeto de software livre do mundo usava uma ferramenta *proprietária* de graça. Em 2005 a empresa retirou a licença gratuita.
:::
:::card Linus Torvalds escreve o Git
<p class="up">abril de 2005</p>

Em cerca de duas semanas, com três metas: ser **rápido**, ser **distribuído** e garantir a **integridade** do histórico (cada commit é identificado pelo hash do seu conteúdo).
:::
:::card GitHub e a adoção em massa
<p class="up">2008 em diante</p>

Um site para hospedar repositórios Git e conversar sobre código (*pull requests*) transformou o Git no padrão de fato. Hoje é usado por praticamente toda a indústria.
:::
::::

:::note
**Curiosidade:** "git" é gíria britânica para "pessoa desagradável". Linus disse que nomeia projetos em homenagem a si mesmo: primeiro o Linux, depois o Git.
:::

:::note
**Sistemas centralizados**, como CVS e Subversion, guardavam o histórico em um servidor e exigiam conexão para fazer commits. No Git, os commits são feitos localmente.
:::

<p class="eyebrow">Introdução</p>

## Que problema o Git resolve

::::columns
:::card Consultar o histórico
O histórico registra quem mudou o quê e quando, junto com a mensagem de cada commit. Você pode recuperar as versões registradas enquanto esse histórico estiver disponível.
:::
:::card Trabalho em paralelo
Com branches, várias pessoas podem trabalhar ao mesmo tempo, ou você pode manter tarefas separadas. Depois, as mudanças são integradas com *merge*.
:::
:::card Desfazer mudanças
Você pode restaurar um arquivo ou reverter um commit ou merge, preservando o trabalho das outras pessoas.
:::
:::card Sincronizar máquinas
Use `push`, `fetch` e `pull` para sincronizar seu repositório com o remoto. O trabalho local pode ser feito offline; a rede é necessária para a sincronização entre máquinas.
:::
::::

<p class="eyebrow">Introdução</p>

## O que o Git não resolve

::::columns
:::card Uma cópia local não basta como backup
Se o repositório só existe na sua máquina, você pode perder o histórico junto com ela. Mantenha uma cópia em outro lugar, como um remoto no GitHub.
:::
:::card Não entende o código
O Git compara **linhas de texto**. Um merge sem conflito pode ainda assim quebrar o programa; quem garante que funciona são os testes e a revisão.
:::
:::card Conflitos exigem uma decisão
Quando o Git não consegue integrar as alterações automaticamente, ele mostra as versões em conflito. Cabe à equipe decidir o conteúdo final.
:::
:::card Arquivos binários grandes
Vídeos, PSDs e conjuntos de dados aumentam o tamanho do repositório e não geram diffs úteis. O Git foi projetado para texto; extensões como o Git LFS ajudam a lidar com arquivos grandes.
:::
:::card Publicação e execução dependem de outras ferramentas
O *push*, por si só, não coloca um site no ar. Outras ferramentas fazem o deploy, o build e os testes, muitas vezes acionadas por mudanças no repositório.
:::
:::card Gestão do projeto
Tarefas, prazos e prioridades são organizados em ferramentas como issues e quadros. O Git registra as versões dos arquivos do projeto.
:::
::::

<p class="eyebrow">Introdução</p>

## Git e GitHub

<div class="flow"><div class="node hi"><b>Git</b><small>programa · roda no seu terminal · 2005 · software livre</small></div><div class="arr"><span class="a">⇄</span>push / pull</div><div class="node"><b>GitHub</b><small>site · hospeda repositórios Git · 2008 · empresa (Microsoft)</small></div></div>

`Git`
: Ferramenta de linha de comando que versiona arquivos. Funciona sem internet e sem GitHub.

`GitHub`
: Serviço na web que hospeda repositórios Git (os *remotos*) e oferece pull requests, revisão, issues, Actions, Pages e Codespaces.

`Alternativas`
: GitLab, Bitbucket, Gitea e Codeberg também hospedam repositórios Git. Os comandos Git continuam os mesmos ao trocar de serviço.

:::note
Conecte sua conta do GitHub para os desafios **06**, **07** e **16**. Nos dois primeiros, você publica uma branch e abre um pull request em um repositório privado. No **16**, você contribui com um fork público.
:::

:::details Leitura opcional na internet
{.links}
- [Pro Git · Sobre controle de versão](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-Sobre-Controle-de-Vers%c3%a3o)<small>git-scm.com/book · pt-br</small>
- [Pro Git · Uma breve história do Git](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-Uma-Breve-Hist%c3%b3ria-do-Git)<small>2005, kernel Linux, BitKeeper</small>
- [Pro Git · O que é Git?](https://git-scm.com/book/pt-br/v2/Primeiros-Passos-O-que-%c3%a9-Git%3F)<small>snapshots, integridade, os três estados</small>
- [GitHub Docs · Sobre o Git](https://docs.github.com/pt/get-started/using-git/about-git)<small>Git vs GitHub, fluxo básico</small>
:::
