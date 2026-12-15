# Autoria do conteúdo

O conteúdo do curso é Markdown, lido pelo GitCourse ao abrir. Para ver uma mudança, rode `build\dev.ps1` (ou feche e reabra a janela de desenvolvimento).

## Estrutura

```text
course.yml                         título, cores, GitHub (client_id, prazo da sessão)
chapters/
  NN-parte/_part.yml               title: "Branches" (só o tema, sem número)
  NN-parte/NN-nome.md              um módulo: front matter + slides
scripts/labs.sh, checks.sh         pastas dos desafios e verificações
docs/gabarito.md                   "## Desafio N — …": a resposta mostrada por "Ver solução"
styles/custom.css                  estilos próprios (diagramas .flow, .gwrap, svg.graph …)
```

As partes e os módulos aparecem na ordem dos nomes das pastas e dos arquivos. O prefixo `NN-` só ordena: a pasta de uma parte é `NN-<tema>` (por exemplo, `04-branches`) e o título em `_part.yml` é só o tema. O único número que o aluno vê é o do desafio (`exercise` na front matter).

## Front matter (o manifesto do módulo)

```yaml
---
duration: 5                         # minutos (aparece na ficha e na lista de módulos)
exercise: "03"                      # número usado por check.sh; sem isso, o módulo só tem slides
folder: 03-branch-de-funcionalidade # pasta em ~/GitCourse/v<versão>/labs (precisa bater com LAB_NOMES)
open: [README.md]                   # arquivos abertos no editor ao começar o desafio
graph: true                         # mostra o grafo do Git automaticamente
requiresInternet: false             # marca "internet" na lista
optional: false                     # mostra o selo opcional no cartão e nos slides
question: "O que mudou no grafo?"   # pergunta para discussão após Verificar
github: false                       # personaliza comandos de demonstração externa
colleague: false                    # mostra o botão Simular o colega (colega.sh)
generated: true                     # o 16 prepara a pasta vazia e o projeto da turma
openGitConfig: false                # abre o gitconfig do curso (desafio 00)
check: auto                         # none para desafios sem verificação
---
```

Os testes da extensão (`extension/test/course.test.js`) conferem que cada desafio aparece uma vez, que a pasta bate com `scripts/lib.sh`, que há um slide do desafio e uma resposta no gabarito, e que nenhum `:::` ficou aberto.

## Slides

O arquivo de um módulo vira slides assim:

- o `# Título` é o nome do módulo (aparece no cabeçalho do painel);
- tudo antes da primeira seção é a **capa**: objetivo `{.lead}`, os comandos do desafio e uma descrição do ponto de partida;
- cada `<p class="eyebrow">…</p>` ou `## Título` no nível de cima começa um slide; um eyebrow seguido de `##` formam um slide só;
- o slide cujo eyebrow começa com **Desafio** (por exemplo, `Desafio · 6 min`) ou cujo título é **O desafio** é o slide do desafio: o botão **Começar o desafio →** leva a ele, e ele aparece no painel do desafio, com **Verificar**, **Ver solução** e, nos desafios que têm pasta do desafio, **Recomeçar**.

Blocos de código e contêineres `:::` nunca são cortados.

## Markdown aceito

CommonMark com HTML, tabelas, listas de definição (`termo` / `: definição`) e:

| Sintaxe | Resultado |
|---|---|
| `{.lead}` na linha acima de um parágrafo | atributos `{.classe #id}` no bloco seguinte |
| `::::columns` + `:::column` | colunas lado a lado |
| `:::card Título` | bloco com título |
| `:::steps` (com lista numerada dentro) | passos numerados |
| `:::note`, `:::tip`, `:::warning`, `:::danger` `[título]` | destaques |
| `:::details Resumo`, `:::hint`, `:::solution` | conteúdo recolhível |

Para aninhar contêineres, use mais dois-pontos no de fora (`::::columns` contém `:::card`).

Em blocos ` ```console ` (ou `shell-session`), as linhas que começam com `$ ` são comandos; as demais são saída ou comentário. Em ` ```bash ` (ou `sh`, `shell`, `zsh`), como no gabarito, toda linha que não está vazia nem é comentário é um comando. Cada comando ganha um botão **Copiar** que copia só aquela linha: em `console`, sem o `$ `; em `bash`, a linha inteira, como está escrita.

Os botões aparecem no slide do desafio, na solução mostrada por **Ver solução** e no primeiro slide de um módulo sem desafio (como **Antes de começar**). Nos demais slides, os blocos `console` e `bash` são exemplos de conceitos, só para leitura: não têm **Copiar** e levam o rótulo "Exemplo · acompanhe com o professor". Blocos de outras linguagens têm um único **Copiar** no cabeçalho, que copia o bloco inteiro.

Organize o desafio em um bloco `:::steps` com uma lista numerada. Todos os passos aparecem juntos. Coloque o resultado esperado e os extras depois do bloco.

Os desafios 06, 07 e 16 têm `github: true` e `requiresInternet: true`. O curso preenche `SEU-USUARIO` com o login e `REPO-DO-CURSO` com o nome do repositório do desafio 06. Os demais desafios funcionam sem internet.

Links para `https://…` abrem no navegador; `#secao` vai para o slide com aquele título; um link para o arquivo de outro módulo (`02-caminhos-que-divergem.md`) abre aquele módulo.
