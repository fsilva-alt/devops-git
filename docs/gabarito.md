# Gabarito

Em cada desafio, **Ver solução** mostra só a seção correspondente. Confira onde você parou antes de repetir um comando. O terminal já abre na pasta certa. Os desafios 06 e 07 usam a mesma pasta.

## Desafio 0 — Configure sua identidade

```bash
git config --global user.name "SEU NOME"
git config --global user.email "SEU EMAIL"
```

A verificação recusa nomes e e-mails de exemplo (`Fulano`, `Seu Nome`, `voce@…`, `@exemplo.*`). Substitua-os pelos seus dados antes de executar os comandos. No GitCourse, o `--global` grava no gitconfig do curso, aberto no editor durante o desafio.

## Desafio 1 — Meu primeiro repositório

```bash
git init
git add bolo-de-cenoura.md
git status
git add .
git commit -m "Cria o livro de receitas"
```

## Desafio 2 — Registrando mudanças

```bash
echo "- 1 pitada de canela" >> bolo-de-cenoura.md
git diff
git add bolo-de-cenoura.md
git diff --staged
git commit -m "Adiciona canela ao bolo"
echo "- Sirva quente" >> pao-de-queijo.md
git add pao-de-queijo.md
git commit -m "Adiciona sugestão de serviço ao pão de queijo"
echo "- Use leite condensado de boa qualidade" >> brigadeiro.md
git add brigadeiro.md
git commit -m "Inclui dica para o brigadeiro"
git log --oneline
```

## Desafio 3 — Branch de funcionalidade

```bash
git switch -c feature/sobremesas
printf '# Sobremesas\n\n- Pudim\n' > sobremesas.md
git add sobremesas.md && git commit -m "Cria lista de sobremesas"
echo "- Mousse" >> sobremesas.md
git commit -am "Adiciona mousse à lista"
git switch main
git merge feature/sobremesas                        # Fast-forward
```

## Desafio 4 — Caminhos que divergem

```bash
git merge feature/bebidas                           # no aviso: Usar esta mensagem
git log --oneline --graph --all
git branch -d feature/bebidas
```

## Desafio 5 — Resolva o conflito

```bash
git merge ajuste-preco                              # CONFLICT
# edite bolo-de-cenoura.md: deixe uma linha "Preço sugerido: R$ 48,00" (ou o valor escolhido)
git add bolo-de-cenoura.md
git commit                                          # no aviso: Usar esta mensagem
```

Missão extra: use **Recomeçar** no 05 e depois `git merge ajuste-preco`, `git merge --abort`.

## Desafio 6 — Seu primeiro push

Use **Ctrl+N** para criar `aprendizados.md`. Escreva três coisas que você aprendeu, salve o arquivo e registre a lista.

```bash
git add aprendizados.md
git commit -m "Registra três aprendizados"
```

Abra [a página de novo repositório do GitHub](https://github.com/new?owner=@me&name=REPO-DO-CURSO&visibility=private). Deixe o repositório privado e vazio, sem README, `.gitignore` nem licença, e clique em **Create repository**.

**No terminal (opcional):** em vez da página do GitHub, crie o repositório com o `gh` do curso. Ele já usa a conexão com o GitHub.

```bash
gh repo create SEU-USUARIO/REPO-DO-CURSO --private
```

Depois, cadastre o `origin` e publique a lista.

```bash
git remote add origin https://github.com/SEU-USUARIO/REPO-DO-CURSO.git
git push -u origin main
git status
```

## Desafio 7 — Seu primeiro pull request

```bash
git switch -c mais-um-aprendizado
```

Acrescente uma linha à lista e salve.

```bash
git add aprendizados.md
git commit -m "Acrescenta mais um aprendizado"
git push -u origin mais-um-aprendizado
```

Abra [o formulário do pull request](https://github.com/SEU-USUARIO/REPO-DO-CURSO/compare/main...mais-um-aprendizado?quick_pull=1&title=Mais+um+aprendizado&body=Acrescenta+uma+linha+%C3%A0+lista.) e clique em **Create pull request**. Na aba **Files changed**, confira o que mudou. Só faça o merge se a alteração estiver certa: volte à aba **Conversation** e use a opção **Create a merge commit**, não **Squash and merge** nem **Rebase and merge**: **Merge pull request** e **Confirm merge**.

**No terminal (opcional):** em vez da página do GitHub, abra, confira e aceite o pull request com o `gh` do curso. Ele já usa a conexão com o GitHub.

```bash
gh pr create --base main --head mais-um-aprendizado --title "Mais um aprendizado" --body "Acrescenta uma linha à lista."
gh pr diff mais-um-aprendizado
gh pr merge mais-um-aprendizado --merge
```

Depois, traga a mudança para a `main` local e apague a branch.

```bash
git switch main
git pull
git branch -d mais-um-aprendizado
```

## Desafio 8 — Commit cirúrgico

```bash
git add bolo-de-cenoura.md
git commit -m "Corrige instrução de mistura do bolo"
git add brigadeiro.md
git commit -m "Adiciona pitada de sal ao brigadeiro"
```

Missão extra: edite `pao-de-queijo.md` no topo e no final. Rode `git add -p pao-de-queijo.md`, respondendo `y` ao primeiro trecho e `n` ao segundo, e faça o commit. Depois use `git add` e faça o commit do restante.

## Desafio 9 — Ignorando o que não importa

```bash
printf '*.log\nbuild/\n.env\n' > .gitignore
git check-ignore -v debug.log build/livro.html .env
git add .gitignore
git commit -m "Ignora logs, build e segredos"
```

Missão extra:

```bash
git rm --cached antigo.log
git commit -m "Para de rastrear antigo.log"
```

## Desafio 10 — Detetive do histórico

| Pergunta | Resposta | Como achar |
|---|---|---|
| Quem alterou o preço do bolo | **Carla Mendes** (commit "Pequenos ajustes") | `git blame bolo-de-cenoura.md` ou `git log -S"45,00"` |
| Commit que criou o pão caseiro | hash de "Adiciona receita de pão caseiro" | `git log --oneline -- pao-caseiro.md` (o mais antigo) |
| Porções depois de "Ajusta porções" | **12** | `git log --oneline` e `git show <hash>` |

Os hashes são determinísticos (autores e datas fixos); confira com `git log --oneline` na sua pasta do desafio.

## Desafio 11 — Desfazendo antes do commit

```bash
git restore bolo-de-cenoura.md
git restore --staged notas-pessoais.md
```

## Desafio 12 — Desfazendo depois do commit

```bash
git commit --amend -m "Adiciona receita de pudim"
git log --oneline                                   # ache "Ajusta ingredientes do brigadeiro"
git revert HASH                                     # no aviso: Usar esta mensagem
```

Se o aluno fez o revert **antes** do amend, acabou alterando a mensagem do revert, e o erro "pudin" permaneceu. Nesse caso, use **Recomeçar** no desafio 12.

## Desafio 13 — Guardando para depois

```bash
git stash
git switch main
sed -i 's/1800 graus/180 graus/' bolo-de-cenoura.md
git commit -am "Corrige temperatura do forno"
git switch feature/sopas
git stash pop
```

## Desafio 14 — O colega invisível

```bash
echo "- Quinta: mousse de maracujá" >> cardapio.md
git commit -am "Adiciona a quinta ao cardápio"
colega.sh 14
git push                                            # rejected
git pull                                            # no aviso: Usar esta mensagem
git push
```

## Desafio 15 — Conflito com o colega

```bash
sed -i 's/R\$ 40,00/R$ 50,00/' bolo-de-cenoura.md
git commit -am "Atualiza preço do bolo para R$ 50,00"
colega.sh 15
git fetch
git log --oneline main..origin/main
git pull                                            # CONFLICT
# edite bolo-de-cenoura.md deixando uma linha de preço
git add bolo-de-cenoura.md
git commit                                          # no aviso: Usar esta mensagem
git push
```

## Desafio 16 — Contribua com um fork

No GitHub, faça um fork de [fsilva-alt/receitas-de-pizza](https://github.com/fsilva-alt/receitas-de-pizza). Se já clonou o projeto, pule o primeiro comando.

```bash
git clone https://github.com/SEU-USUARIO/receitas-de-pizza.git .
git remote add upstream https://github.com/fsilva-alt/receitas-de-pizza.git
git fetch upstream
git switch -c minha-pizza
```

Use **Ctrl+N** para criar `pizza.md`. Escreva uma receita como a de `mucarela.md` e salve.

```bash
git add pizza.md
git diff --staged
git commit -m "Adiciona minha receita de pizza"
git push -u origin minha-pizza
```

Confira a receita. Depois, abra [o formulário do pull request](https://github.com/fsilva-alt/receitas-de-pizza/compare/main...SEU-USUARIO:minha-pizza?quick_pull=1&title=Minha+receita+de+pizza&body=Receita+da+aula+de+Git.), da `minha-pizza` do seu fork para a `main` da turma, com o título e a descrição preenchidos. Pelo banner **Compare & pull request** do seu fork, o formulário abre sem esse título e essa descrição: escreva `Minha receita de pizza` no título e `Receita da aula de Git.` na descrição. Clique em **Create pull request** para abrir um pull request público no projeto da turma.

**No terminal (opcional):** em vez do formulário do GitHub, abra o pull request com o `gh` do curso. Ele já usa a conexão com o GitHub.

```bash
gh pr create --repo fsilva-alt/receitas-de-pizza --base main --head SEU-USUARIO:minha-pizza --title "Minha receita de pizza" --body "Receita da aula de Git."
```
