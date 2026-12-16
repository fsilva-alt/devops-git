#!/usr/bin/env bash
# Verificações de cada desafio. Carregado por check.sh.
# Cada função verificar_NN roda dentro da pasta do desafio e registra falhas
# com falhar "o que está errado" "dica". A missão extra usa extra_ok / extra_nao.

FALHAS=()          # "problema\n   💡 dica", para o relatório no terminal
FALHAS_PROBLEMA=() # as mesmas falhas, separadas, para a saída --json (painel do GitCourse)
FALHAS_DICA=()
EXTRA=""

falhar()    { FALHAS+=("$1"$'\n'"   💡 $2"); FALHAS_PROBLEMA+=("$1"); FALHAS_DICA+=("$2"); }
extra_ok()  { EXTRA="ok"; }
extra_nao() { EXTRA="nao"; }

# --- predicados auxiliares ---------------------------------------------------

arvore_limpa()      { [[ -z "$(g status --porcelain)" ]]; }
branch_atual()      { g symbolic-ref --short -q HEAD || printf 'HEAD solta'; }
tem_commit()        { g rev-parse --verify -q HEAD >/dev/null 2>&1; }
existe_no_head()    { g cat-file -e "HEAD:$1" 2>/dev/null; }
commits_desde()     { g rev-list --count "$1..HEAD"; }
merges_desde()      { g rev-list --merges "$1..HEAD"; }
n_pais()            { g rev-list --parents -n 1 "$1" | wc -w | awk '{print $1-1}'; }
existe_branch()     { g show-ref --verify -q "refs/heads/$1"; }
tem_marcadores()    { grep -rlE '^(<{7}|={7}|>{7})( |$)' --exclude-dir=.git . 2>/dev/null; }

exigir_arvore_limpa() {
  arvore_limpa || falhar "Ainda há mudanças não commitadas (veja git status)." \
    "Faça commit do que falta ou desfaça o que não deveria estar aí."
}

exigir_branch() {
  local atual; atual="$(branch_atual)"
  [[ "$atual" == "$1" ]] || falhar "Você está na branch '$atual', mas deveria terminar na '$1'." \
    "Use: git switch $1"
}

exigir_sem_merge_pendente() {
  if [[ -f .git/MERGE_HEAD ]]; then
    falhar "Há um merge em andamento que não foi concluído." \
      "Resolva os conflitos, adicione o arquivo com git add e conclua com git commit. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  fi
}

# ---------------------------------------------------------------------------
# Desafio 0 — Configure sua identidade (não depende de pasta de lab)
# ---------------------------------------------------------------------------
verificar_00() {
  local nome email
  nome="$(git config --global --get user.name || true)"
  email="$(git config --global --get user.email || true)"

  if [[ -z "$nome" ]]; then
    falhar "user.name não está configurado." \
      'Copie o comando do passo 1. No terminal, troque SEU NOME pelo seu nome antes de pressionar Enter.'
  elif [[ "${nome,,}" == *"fulano"* || "${nome,,}" == *"seu nome"* || "${nome,,}" == *"beltrano"* || "${nome,,}" == *"sicrano"* ]]; then
    falhar "user.name ainda é um exemplo ('$nome')." \
      "Use o seu nome de verdade: é ele que vai assinar cada commit."
  fi

  if [[ -z "$email" ]]; then
    falhar "user.email não está configurado." \
      'Copie o comando do passo 2. No terminal, troque SEU EMAIL pelo endereço que vai aparecer nos commits.'
  elif [[ ! "$email" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
    falhar "user.email ('$email') não parece um e-mail." "Confira se digitou o endereço completo."
  elif [[ "${email,,}" == *"fulanodetal"* || "${email,,}" == voce@* || "${email,,}" == *"@exemplo."* ]]; then
    falhar "user.email ainda é um exemplo ('$email')." \
      "Use um endereço de treino, como ana@curso.test."
  fi

  local branch editor
  branch="$(git config --global --get init.defaultBranch || true)"
  editor="$(git config --global --get core.editor || true)"
  [[ "$branch" == "main" ]] || falhar "init.defaultBranch não está definido como main." \
    "git config --global init.defaultBranch main"
  [[ -n "$editor" ]] || falhar "core.editor não está definido; o Git pode abrir o Vim no meio da aula." \
    'git config --global core.editor "code --wait"'

  if (( ${#FALHAS[@]} == 0 )); then
    info "Nome e e-mail configurados no Git do curso."
  fi
}

# ---------------------------------------------------------------------------
# Desafio 1 — Meu primeiro repositório
# ---------------------------------------------------------------------------
verificar_01() {
  if [[ ! -d .git ]]; then
    falhar "Esta pasta ainda não é um repositório Git." "Rode git init dentro da pasta do desafio."
    return
  fi
  if ! tem_commit; then
    falhar "O repositório existe, mas ainda não tem nenhum commit." \
      "Use git add . e depois git commit -m \"Cria o livro de receitas\"."
    return
  fi
  local nao_rastreados; nao_rastreados="$(g ls-files --others --exclude-standard)"
  [[ -z "$nao_rastreados" ]] || falhar "Ainda há arquivos não rastreados: $(echo "$nao_rastreados" | tr '\n' ' ')" \
    "Adicione com git add e faça commit."
  local n_md; n_md="$(g ls-files | grep -c '\.md$' || true)"
  (( n_md >= 3 )) || falhar "Só $n_md receita(s) estão no repositório; esperava 3." \
    "Confira com git status quais arquivos faltam."
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 2 — Registrando mudanças
# ---------------------------------------------------------------------------
verificar_02() {
  local total; total="$(g rev-list --count HEAD)"
  (( total >= 4 )) || falhar "O histórico tem $total commit(s); o desafio pede pelo menos 4." \
    "Altere uma receita, git add, git commit -m \"...\" e repita."
  local repetidas; repetidas="$(g log --format=%s | sort | uniq -d)"
  [[ -z "$repetidas" ]] || falhar "Há mensagens de commit repetidas: $(echo "$repetidas" | tr '\n' ';')" \
    "Cada mensagem deve dizer o que mudou naquele commit."
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 3 — Branch de funcionalidade
# ---------------------------------------------------------------------------
verificar_03() {
  local base; base="$(lab_meta_get base)"
  exigir_branch main
  existe_no_head sobremesas.md || falhar "sobremesas.md não está na main." \
    "Crie o arquivo na branch feature/sobremesas, faça commit, volte para main e rode git merge feature/sobremesas."
  local n; n="$(commits_desde "$base")"
  (( n >= 2 )) || falhar "A main tem $n commit(s) novo(s); esperava pelo menos 2 vindos da branch." \
    "Faça dois commits na feature/sobremesas antes do merge."
  [[ -z "$(merges_desde "$base")" ]] || falhar "Apareceu um merge commit, mas aqui o merge deveria ser fast-forward." \
    "Não faça commits na main antes do merge; use o botão Recomeçar se precisar."
  if existe_branch feature/sobremesas; then
    g merge-base --is-ancestor feature/sobremesas main || falhar "A feature/sobremesas tem commits que não chegaram na main." \
      "git switch main && git merge feature/sobremesas"
    if (( n >= 2 )) && ! g rev-list "$base..feature/sobremesas" | grep -q .; then
      falhar "Os commits novos foram feitos direto na main; a feature/sobremesas ficou para trás." \
        "A ideia é commitar na branch e trazer para a main com merge. Use o botão Recomeçar."
    fi
  else
    falhar "A branch feature/sobremesas não existe." "git switch -c feature/sobremesas"
  fi
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 4 — Caminhos que divergem
# ---------------------------------------------------------------------------
verificar_04() {
  local base; base="$(lab_meta_get base)"
  exigir_branch main
  exigir_sem_merge_pendente
  [[ -n "$(merges_desde "$base")" ]] || falhar "Não há merge commit na main." \
    "git merge feature/bebidas"
  existe_no_head bebidas.md || falhar "bebidas.md não está na main." "O merge trouxe a branch inteira?"
  if existe_branch feature/bebidas; then
    falhar "A branch feature/bebidas ainda existe." "Depois do merge, apague com git branch -d feature/bebidas"
  fi
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 5 — Resolva o conflito
# ---------------------------------------------------------------------------
exigir_preco_unico() {
  local receita
  receita="$(g show HEAD:bolo-de-cenoura.md 2>/dev/null || true)"
  if [[ "$(grep -c '^Preço sugerido:' <<<"$receita" || true)" != 1 ]] ||
     ! grep -qE '^Preço sugerido: R\$ [0-9]+,[0-9]{2}$' <<<"$receita"; then
    falhar "O bolo precisa de uma única linha de preço." \
      "Deixe só o preço escolhido no formato 'Preço sugerido: R\$ 48,00'. Salve e faça commit da correção."
  fi
}

verificar_05() {
  local base tip; base="$(lab_meta_get base)"; tip="$(lab_meta_get tip_ajuste)"
  exigir_branch main
  if [[ -f .git/MERGE_HEAD ]]; then
    falhar "O merge ainda não foi concluído." \
      "Edite bolo-de-cenoura.md, remova os marcadores e use git add bolo-de-cenoura.md e git commit. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
    return
  fi
  local m; m="$(tem_marcadores || true)"
  [[ -z "$m" ]] || falhar "Ainda há marcadores de conflito em: $(echo "$m" | tr '\n' ' ')" \
    "Apague as linhas <<<<<<<, ======= e >>>>>>> deixando só o conteúdo final."
  if ! g merge-base --is-ancestor "$tip" HEAD; then
    falhar "A branch ajuste-preco ainda não foi integrada à main." "git merge ajuste-preco"
  elif [[ -z "$(merges_desde "$base")" ]]; then
    falhar "Não encontrei o merge commit." "Depois de resolver o conflito, use git add e git commit. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  fi
  exigir_preco_unico
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# O gh do curso usa a mesma sessão HTTPS que o Git.
conta_github() {
  conta="${GITCOURSE_GITHUB_LOGIN:-}"
  if [[ -z "$conta" ]]; then conta="$(gh api user --jq .login 2>/dev/null || true)"; fi
  if [[ ! "$conta" =~ ^[a-zA-Z0-9-]+$ ]]; then
    falhar "Falta entrar no GitHub." "Clique em Conectar GitHub e autorize no navegador."
    return 1
  fi
}

sincronizar_com_remoto() {
  local url
  url="$(g config --get remote.origin.url || true)"
  if [[ -z "$url" ]]; then
    falhar "Este repositório ainda não tem um remoto chamado origin." "No passo 3 do desafio 06, crie o repositório no GitHub e adicione o origin."
    return 1
  fi
  conta_github || return 1
  repo="${url#https://github.com/}"
  repo="${repo%.git}"
  if [[ "$url" != https://github.com/* || "$repo" != "$conta/"* || ! "$repo" =~ ^[a-zA-Z0-9-]+/[a-zA-Z0-9._-]+$ ]]; then
    falhar "Não consegui confirmar o endereço do seu repositório no GitHub." "Confira git remote -v e use o endereço HTTPS da conta @$conta."
    return 1
  fi
  if ! publicado="$(gh api "repos/$repo/branches/main" --jq .commit.sha 2>/dev/null)" || [[ -z "$publicado" ]]; then
    if ! g rev-parse --verify -q origin/main >/dev/null; then
      falhar "O remoto ainda não tem a branch main ou está inacessível." "Confira a conexão e rode git push -u origin main."
    else
      falhar "Não consegui confirmar a publicação no GitHub." "Confira sua conexão, a conta e o endereço de origin."
    fi
    return 1
  fi
}

verificar_06() {
  exigir_branch main
  if existe_no_head aprendizado.md && ! existe_no_head aprendizados.md; then
    falhar "O arquivo está no singular. Use aprendizados.md." \
      "Renomeie com git mv aprendizado.md aprendizados.md, faça o commit e publique."
  elif ! existe_no_head aprendizados.md; then
    falhar "aprendizados.md não está commitado." \
      "Crie o arquivo com três coisas que aprendeu, git add aprendizados.md e git commit."
  elif ! g show HEAD:aprendizados.md | grep -q '[^[:space:]]'; then
    falhar "aprendizados.md está vazio." "Escreva seus três aprendizados, salve, faça commit e publique."
  fi
  sincronizar_com_remoto || return 0
  if [[ "$(g rev-parse HEAD)" != "$publicado" ]]; then
    falhar "A main local e a origin/main são diferentes." "Confira git status. Use git push se estiver à frente e git pull se estiver atrás."
  fi
  if [[ "$(g rev-parse --abbrev-ref 'main@{upstream}' 2>/dev/null || true)" != "origin/main" ]]; then
    falhar "A main local não está ligada à origin/main (sem upstream)." "git push -u origin main"
  fi
  exigir_arvore_limpa
}

verificar_07() {
  if ! g cat-file -e main:aprendizados.md 2>/dev/null || ! g remote get-url origin >/dev/null 2>&1; then
    falhar "O desafio 07 continua na pasta do 06." "Conclua o desafio 06 e confira a publicação de aprendizados.md antes de abrir o PR."
    return
  fi
  exigir_branch main
  sincronizar_com_remoto || return 0
  if [[ "$(g rev-parse HEAD)" != "$publicado" ]]; then
    falhar "A main local está diferente da origin/main." "Volte à main com git switch main e rode git pull."
  fi
  local merge
  if ! merge="$(gh api "repos/$repo/pulls?state=closed&base=main&head=$conta:mais-um-aprendizado" \
      --jq '[.[] | select(.merged_at != null)][0].merge_commit_sha // ""' 2>/dev/null)"; then
    falhar "Não consegui consultar o pull request no GitHub." "Confira se a sessão do GitHub está ativa."
  elif [[ -z "$merge" ]] || ! g merge-base --is-ancestor "$merge" main 2>/dev/null; then
    falhar "A main local ainda não inclui o pull request." "Confira o merge no GitHub, volte à main e rode git pull."
  fi
  local n; n="$(g rev-list --count HEAD -- aprendizados.md)"
  (( n >= 2 )) || falhar "aprendizados.md tem $n commit(s); esperava pelo menos 2 (o do desafio 06 e o do PR)." \
    "Edite o arquivo numa branch, faça commit, push, abra o PR e faça merge."
  local outras; outras="$(g branch --format='%(refname:short)' | grep -vx main || true)"
  if [[ -n "$outras" ]]; then
    local pendentes; pendentes="$(g branch --no-merged main --format='%(refname:short)' || true)"
    if [[ -n "$pendentes" ]]; then
      falhar "A(s) branch(es) $(echo "$pendentes" | tr '\n' ' ') ainda não foram integradas à main." \
        "Aceite a proposta e rode git pull na main."
    else
      falhar "A(s) branch(es) local(is) $(echo "$outras" | tr '\n' ' ') já foram integradas; apague-as." \
        "git branch -d <nome-da-branch>"
    fi
  fi
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 8 — Commit cirúrgico
# ---------------------------------------------------------------------------
verificar_08() {
  local base; base="$(lab_meta_get base)"
  local n; n="$(commits_desde "$base")"
  if (( n < 2 )); then
    falhar "Há $n commit(s) novo(s); esperava um para cada arquivo (2)." \
      "Use git add <arquivo> com um arquivo por vez e faça commit entre eles."
  fi
  local c arquivos tocou_bolo=0 tocou_brig=0 n_pao=0
  for c in $(g rev-list "$base..HEAD"); do
    arquivos="$(g diff-tree --no-commit-id --name-only -r "$c")"
    local qtd; qtd="$(echo "$arquivos" | grep -c . || true)"
    if (( qtd != 1 )); then
      falhar "O commit $(g log -1 --format='%h \"%s\"' "$c") toca $qtd arquivos." \
        "Cada commit deste desafio deve tocar exatamente um arquivo."
    fi
    grep -qx 'bolo-de-cenoura.md' <<<"$arquivos" && tocou_bolo=1
    grep -qx 'brigadeiro.md' <<<"$arquivos" && tocou_brig=1
    grep -qx 'pao-de-queijo.md' <<<"$arquivos" && n_pao=$((n_pao + 1))
  done
  (( tocou_bolo )) || falhar "Nenhum commit novo contém a mudança em bolo-de-cenoura.md." \
    "git add bolo-de-cenoura.md && git commit -m \"...\""
  (( tocou_brig )) || falhar "Nenhum commit novo contém a mudança em brigadeiro.md." \
    "git add brigadeiro.md && git commit -m \"...\""
  [[ -z "$(g status --porcelain -- bolo-de-cenoura.md brigadeiro.md)" ]] || \
    falhar "As mudanças no bolo e no brigadeiro ainda não estão todas commitadas." "Veja git status."
  if (( n_pao >= 2 )); then extra_ok; else extra_nao; fi
}

# ---------------------------------------------------------------------------
# Desafio 9 — Ignorando o que não importa
# ---------------------------------------------------------------------------
verificar_09() {
  if ! existe_no_head .gitignore; then
    falhar "O arquivo .gitignore ainda não foi commitado." \
      "Crie o .gitignore, confira com git status e faça commit dele."
  fi
  local p
  for p in debug.log erros.log build/livro.html .env; do
    g check-ignore -q "$p" || falhar "O arquivo $p não está sendo ignorado." \
      "Adicione um padrão ao .gitignore (por exemplo *.log, build/ ou .env) e confira com git check-ignore -v $p"
  done
  local rastreado_ignorado; rastreado_ignorado="$(g ls-files -ci --exclude-standard | grep -v '^antigo.log$' || true)"
  [[ -z "$rastreado_ignorado" ]] || falhar "Arquivos ignorados continuam rastreados: $(echo "$rastreado_ignorado" | tr '\n' ' ')" \
    "git rm --cached <arquivo> e commit."
  exigir_arvore_limpa
  # Missão extra: antigo.log estava rastreado e deve sair do repositório, sem sair do disco
  if ! existe_no_head antigo.log && [[ -f antigo.log ]] && g check-ignore -q antigo.log; then
    extra_ok
  else
    extra_nao
  fi
}

# ---------------------------------------------------------------------------
# Desafio 10 — Detetive do histórico
# ---------------------------------------------------------------------------
verificar_10() {
  if [[ ! -f respostas.txt ]]; then
    falhar "O arquivo respostas.txt não existe." "Ele foi apagado? Recupere com git restore respostas.txt"
    return
  fi
  mapfile -t R < <(grep -E '^R:' respostas.txt | sed -E 's/^R:[[:space:]]*//; s/[[:space:]]+$//')
  local r1="${R[0]:-}" r2="${R[1]:-}" r3="${R[2]:-}"

  local autor_preco; autor_preco="$(g log --format=%an -S'45,00' -- bolo-de-cenoura.md | tail -1)"
  local hash_pao;    hash_pao="$(g log --format=%H --diff-filter=A -- pao-caseiro.md)"

  local primeiro_nome="${autor_preco%% *}"; primeiro_nome="${primeiro_nome,,}"
  if [[ -z "$r1" ]]; then
    falhar "A resposta 1 está em branco." "Tente git blame bolo-de-cenoura.md ou git log -S\"45,00\" -- bolo-de-cenoura.md"
  elif [[ "${r1,,}" != *"$primeiro_nome"* ]]; then
    falhar "A resposta 1 ('$r1') não confere." "Quem foi a última pessoa a mexer na linha do preço? git blame mostra."
  fi

  local r2l="${r2,,}"
  if [[ -z "$r2" ]]; then
    falhar "A resposta 2 está em branco." "Tente git log --oneline -- pao-caseiro.md"
  elif (( ${#r2l} < 4 )) || [[ "$hash_pao" != "$r2l"* ]]; then
    falhar "A resposta 2 ('$r2') não é o hash do commit que criou pao-caseiro.md." \
      "git log --oneline -- pao-caseiro.md mostra os commits que tocaram o arquivo; o mais antigo é o que criou."
  fi

  if [[ -z "$r3" ]]; then
    falhar "A resposta 3 está em branco." "Ache o hash com git log --oneline e veja a mudança com git show <hash>"
  elif ! grep -qE '(^|[^0-9])12([^0-9]|$)' <<<"$r3"; then
    falhar "A resposta 3 ('$r3') não confere." "Use git show no commit \"Ajusta porções\" e leia a linha marcada com +."
  fi
}

# ---------------------------------------------------------------------------
# Desafio 11 — Desfazendo antes do commit
# ---------------------------------------------------------------------------
verificar_11() {
  local base; base="$(lab_meta_get base)"
  if (( $(commits_desde "$base") > 0 )); then
    falhar "Você fez um commit, mas este desafio se resolve sem commit nenhum." \
      "Use o botão Recomeçar"
    return
  fi
  g diff --quiet HEAD -- bolo-de-cenoura.md || falhar "bolo-de-cenoura.md ainda não voltou ao conteúdo do último commit." \
    "git restore bolo-de-cenoura.md"
  g diff --cached --quiet || falhar "Ainda há algo na staging area: $(g diff --cached --name-only | tr '\n' ' ')" \
    "git restore --staged <arquivo>"
  [[ -f notas-pessoais.md ]] || falhar "notas-pessoais.md foi apagado; a ideia era só tirá-lo da staging." \
    "Use o botão Recomeçar"
}

# ---------------------------------------------------------------------------
# Desafio 12 — Desfazendo depois do commit
# ---------------------------------------------------------------------------
verificar_12() {
  local base bug; base="$(lab_meta_get base)"; bug="$(lab_meta_get bug)"
  exigir_sem_merge_pendente
  if [[ -f .git/REVERT_HEAD ]]; then
    falhar "Há um revert em andamento." "Conclua com git revert --continue ou cancele com git revert --abort."
  fi
  if g log --format=%s | grep -q 'pudin'; then
    falhar "A mensagem com erro de digitação (\"pudin\") ainda está no histórico." \
      "Se ela é o último commit: git commit --amend -m \"Adiciona receita de pudim\". Se não é mais, use o botão Recomeçar."
  fi
  g log --format=%s | grep -q 'pudim' || falhar "Não encontrei um commit com a mensagem corrigida (\"pudim\")." \
    "git commit --amend -m \"Adiciona receita de pudim\""
  if g merge-base --is-ancestor "$bug" HEAD; then
    :
  else
    falhar "O commit que introduziu o bug sumiu do histórico." \
      "O revert cria um commit novo que desfaz o antigo, sem apagá-lo. Clique em Recomeçar e tente git revert com o hash do erro. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  fi
  if g show HEAD:brigadeiro.md 2>/dev/null | grep -q 'colher de sopa de sal'; then
    falhar "O brigadeiro ainda leva sal." "Encontre o commit culpado com git log --oneline e desfaça com git revert seguido do hash. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  fi
  g show HEAD:brigadeiro.md 2>/dev/null | grep -q 'manteiga' || falhar "brigadeiro.md não tem mais a manteiga." \
    "O revert deveria devolver a linha original."
  # A mensagem do revert pode ter sido reescrita na aba: vale um commit cuja mudança é o inverso
  # exato da do commit do erro.
  local alvo c revertido=""
  alvo="$(g diff "$bug~1" "$bug" | g patch-id --stable | cut -d' ' -f1)"
  for c in $(g rev-list "$base..HEAD"); do
    if [[ "$(g diff "$c" "$c~1" 2>/dev/null | g patch-id --stable | cut -d' ' -f1)" == "$alvo" ]]; then revertido=1; break; fi
  done
  [[ -n "$revertido" ]] || falhar "Não há um commit de revert no histórico." "git revert HASH"
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Desafio 13 — Guardando para depois
# ---------------------------------------------------------------------------
verificar_13() {
  local base; base="$(lab_meta_get base)"
  local bolo_main; bolo_main="$(g show main:bolo-de-cenoura.md)"
  if grep -q '1800 graus' <<<"$bolo_main"; then
    falhar "O bolo na main ainda vai ao forno a 1800 graus." \
      "Guarde seu trabalho com git stash, vá para a main, corrija para 180 e faça commit."
  fi
  (( $(g rev-list --count "$base..main") >= 1 )) || falhar "A main não tem commit novo com a correção." \
    "git switch main, corrija, git commit -am \"Corrige temperatura do forno\""
  [[ -z "$(g stash list)" ]] || falhar "Ainda há algo guardado no stash." "git stash pop (na branch feature/sopas)"
  exigir_branch feature/sopas
  local sopas
  sopas="$(cat sopas.md 2>/dev/null || true)"
  if ! grep -q '2 batatas' <<<"$sopas"; then
    falhar "O trabalho em sopas.md (as batatas, cenouras...) não voltou." \
      "Na branch feature/sopas, rode git stash pop."
  fi
  [[ -z "$(merges_desde "$base")" ]] || falhar "Apareceu um merge commit, o que não era esperado aqui." \
    "Use o botão Recomeçar se ficou confuso."
}

# ---------------------------------------------------------------------------
# Desafios 14 e 15 — remoto simulado
# ---------------------------------------------------------------------------
verificar_remoto_comum() {
  local nn="$1"
  local bare; bare="$(lab_remoto "$nn")"
  local base; base="$(lab_meta_get base)"
  exigir_branch main
  exigir_sem_merge_pendente
  g fetch -q origin
  local remoto_head; remoto_head="$(g rev-parse origin/main)"
  if ! g -C "$bare" log --format=%an "$base..main" | grep -q "$COLEGA_NOME"; then
    falhar "O colega ainda não publicou nada no remoto." "Rode: colega.sh $nn"
  fi
  if [[ "$(g rev-parse HEAD)" != "$remoto_head" ]]; then
    local ahead behind
    ahead="$(g rev-list --count origin/main..HEAD)"; behind="$(g rev-list --count HEAD..origin/main)"
    falhar "Sua main e a origin/main não estão iguais (você está $ahead à frente e $behind atrás)." \
      "Se estiver atrás, use git pull. Quando o Git abrir a mensagem, clique em Usar esta mensagem. Se estiver à frente, use git push."
  fi
  if ! g -C "$bare" log --format=%an "$base..main" | grep -v "$COLEGA_NOME" | grep -q .; then
    falhar "O remoto ainda não tem nenhum commit seu." "Faça commit e git push."
  fi
  exigir_arvore_limpa
}

verificar_14() { verificar_remoto_comum 14; }

verificar_15() {
  verificar_remoto_comum 15
  local base; base="$(lab_meta_get base)"
  local m; m="$(tem_marcadores || true)"
  [[ -z "$m" ]] || falhar "Ainda há marcadores de conflito em: $(echo "$m" | tr '\n' ' ')" \
    "Edite o arquivo deixando só o conteúdo final. Use git add e git commit. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  [[ -n "$(merges_desde "$base")" ]] || falhar "Não há merge commit integrando a mudança do colega." \
    "Use git pull para integrar o commit do colega. Resolva o conflito, faça git add, git commit e git push. Quando o Git abrir a mensagem, clique em Usar esta mensagem."
  exigir_preco_unico
}

# ---------------------------------------------------------------------------
# Desafio 16 — o fork e o pull request ficam no GitHub
verificar_16() {
  if [[ ! -d .git ]]; then
    falhar "Falta clonar o fork na pasta do desafio." "Crie o fork no GitHub e copie o comando do passo 2."
    return
  fi
  conta_github || return 0
  local origem turma
  origem="$(g config --get remote.origin.url || true)"
  turma="$(g config --get remote.upstream.url || true)"
  if [[ "${origem%.git}" != "https://github.com/$conta/receitas-de-pizza" ]]; then
    falhar "O origin precisa apontar para o seu fork. Confira se você clonou o projeto original por engano." \
      "git remote set-url origin https://github.com/$conta/receitas-de-pizza.git"
  fi
  if [[ "${turma%.git}" != "https://github.com/fsilva-alt/receitas-de-pizza" ]]; then
    falhar "Falta o remoto upstream com o endereço do projeto da turma." \
      "git remote add upstream https://github.com/fsilva-alt/receitas-de-pizza.git"
  fi
  if ! existe_branch minha-pizza; then
    falhar "A branch minha-pizza não existe." "git switch -c minha-pizza"
    return
  fi
  exigir_branch minha-pizza
  local base ponta
  base="$(g merge-base upstream/main minha-pizza 2>/dev/null || true)"
  if [[ -z "$base" ]]; then falhar "Falta buscar a main da turma." "git fetch upstream"; return; fi
  ponta="$(g rev-parse minha-pizza)"
  if ! g merge-base --is-ancestor "$base" "$ponta" ||
     ! g diff --name-only --diff-filter=A "$base" "$ponta" -- pizza.md | grep -q . ||
     ! g show minha-pizza:pizza.md | grep -q '[^[:space:]]'; then
    falhar "A branch minha-pizza precisa incluir a receita em pizza.md." "Salve a receita, adicione pizza.md e faça o commit."
  fi
  if [[ "$(g rev-parse --abbrev-ref 'minha-pizza@{upstream}' 2>/dev/null || true)" != "origin/minha-pizza" ]]; then
    falhar "A branch ainda não está ligada a origin/minha-pizza (sem upstream)." "git push -u origin minha-pizza"
  elif [[ "$ponta" != "$(gh api "repos/$conta/receitas-de-pizza/branches/minha-pizza" --jq .commit.sha 2>/dev/null || true)" ]]; then
    falhar "Não consegui confirmar a branch minha-pizza no seu fork." "Confira a conexão e rode git push -u origin minha-pizza."
  elif ! proposta="$(gh api "repos/fsilva-alt/receitas-de-pizza/pulls?state=all&base=main&head=$conta:minha-pizza" \
      --jq '[.[] | select(.state == "open" or .merged_at != null)][0].head.sha // ""' 2>/dev/null)"; then
    falhar "Não consegui consultar o pull request." "Confira a conexão com o GitHub."
  elif [[ "$ponta" != "$proposta" ]]; then
    falhar "A turma ainda não recebeu esta versão da receita." "Confira o último push e abra o pull request do passo 7."
  fi
  exigir_arvore_limpa
}

# ---------------------------------------------------------------------------
# Relatório
# ---------------------------------------------------------------------------

# json_str TEXTO — imprime TEXTO como string JSON.
json_str() {
  local s="$1"
  s="${s//\\/\\\\}"; s="${s//\"/\\\"}"
  s="${s//$'\n'/\\n}"; s="${s//$'\r'/\\r}"; s="${s//$'\t'/\\t}"
  s="${s//$'\e'/}"
  printf '"%s"' "$s"
}

# relatorio_json NN — o mesmo resultado de relatorio, em JSON, para o painel do GitCourse.
relatorio_json() {
  local nn="$1" i sep=""
  printf '{"desafio":%s,"titulo":%s,"ok":%s,"extra":%s,"falhas":[' \
    "$(json_str "$nn")" "$(json_str "$(lab_nome "$nn")")" \
    "$( (( ${#FALHAS_PROBLEMA[@]} == 0 )) && echo true || echo false)" "$(json_str "$EXTRA")"
  for i in "${!FALHAS_PROBLEMA[@]}"; do
    printf '%s{"problema":%s,"dica":%s}' "$sep" "$(json_str "${FALHAS_PROBLEMA[$i]}")" "$(json_str "${FALHAS_DICA[$i]}")"
    sep=","
  done
  printf '],"mensagens":['
  sep=""
  for i in "${!MENSAGENS[@]}"; do printf '%s%s' "$sep" "$(json_str "${MENSAGENS[$i]}")"; sep=","; done
  printf ']}\n'
  (( ${#FALHAS_PROBLEMA[@]} == 0 ))
}

relatorio() {
  local nn="$1"
  local titulo; titulo="Desafio $nn — $(lab_nome "$nn")"
  if (( ${#FALHAS[@]} == 0 )); then
    ok "${C_NEG}$titulo${C_FIM}: concluído! 🎉"
  else
    erro "${C_NEG}$titulo${C_FIM}: ainda não. Encontrei ${#FALHAS[@]} ponto(s) para ajustar:"
    local f
    for f in "${FALHAS[@]}"; do printf '\n • %s\n' "$f"; done
    printf '\n'
  fi
  case "$EXTRA" in
    ok)  ok "Missão extra: concluída!" ;;
    nao) info "Missão extra: ainda não (opcional)." ;;
  esac
  (( ${#FALHAS[@]} == 0 ))
}
