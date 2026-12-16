#!/usr/bin/env bash
# Suíte de testes DE DESENVOLVIMENTO do curso (não é usada na aula).
#
# Para cada desafio, exercita três situações e confere a resposta de check.sh:
#   vazio  -> o aluno não fez nada: deve reprovar;
#   errado -> o aluno fez algo plausível, mas incorreto: deve reprovar com a dica certa;
#   certo  -> a solução do gabarito: deve aprovar (e reconhecer a missão extra, quando há).
#
# Roda no Git Bash do Windows, de preferência o mesmo empacotado no GitCourse.exe
# (veja tests/rodar.ps1). Tudo acontece em pastas temporárias: o GIT_CONFIG_GLOBAL e o
# LABS_DIR apontam para lá, então a configuração do Git e os labs reais ficam intactos.
# Os desafios 06, 07 e 16 usam repositórios bare locais no papel do GitHub.

set -euo pipefail

FONTE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # o repositório em desenvolvimento
export GIT_EDITOR=false         # qualquer espera pelo editor interromperia a prática guiada
export LANG=C.UTF-8

# Ambiente isolado, igual ao que o GitCourse monta para o aluno.
TESTE_DIR="$(mktemp -d)"
trap 'cd /; rm -rf "$TESTE_DIR"' EXIT
export LABS_DIR="$TESTE_DIR/GitCourse/labs"
export GIT_CONFIG_GLOBAL="$TESTE_DIR/profile/gitconfig"
mkdir -p "$(dirname "$GIT_CONFIG_GLOBAL")"
: > "$GIT_CONFIG_GLOBAL"
export GIT_CONFIG_NOSYSTEM=1     # sem o gitconfig do Portable Git (e o gerenciador de credenciais dele)
export GIT_CONFIG_COUNT=3
export GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false
export GIT_CONFIG_KEY_1=core.fscache GIT_CONFIG_VALUE_1=true
export GIT_CONFIG_KEY_2=core.symlinks GIT_CONFIG_VALUE_2=false

if [[ -t 1 ]]; then C_VERDE=$'\e[32m'; C_VERM=$'\e[31m'; C_NEG=$'\e[1m'; C_FIM=$'\e[0m'; else C_VERDE=""; C_VERM=""; C_NEG=""; C_FIM=""; fi
ok()   { printf '%s\n' "${C_VERDE}✅${C_FIM} $*"; }
erro() { printf '%s\n' "${C_VERM}❌${C_FIM} $*" >&2; }

TOTAL=0; OKS=0; FALHOU=0
CHECK=check.sh

passo() { printf '\n%s\n' "${C_NEG}== $*${C_FIM}"; }
conta_ok() { TOTAL=$((TOTAL + 1)); OKS=$((OKS + 1)); ok "$*"; }
conta_falha() { TOTAL=$((TOTAL + 1)); FALHOU=1; erro "$*"; }

# reprova NN "rótulo" ["trecho esperado na saída"]
reprova() {
  local nn="$1" rotulo="$2" trecho="${3:-}" saida
  if saida="$("$CHECK" "$nn" 2>&1)"; then
    conta_falha "$nn $rotulo: check.sh aprovou, mas deveria reprovar"; printf '%s\n' "$saida"; return
  fi
  if [[ -n "$trecho" ]] && ! grep -qF -- "$trecho" <<<"$saida"; then
    conta_falha "$nn $rotulo: reprovou, mas sem a dica esperada ('$trecho')"; printf '%s\n' "$saida"; return
  fi
  conta_ok "$nn $rotulo: reprova${trecho:+ e aponta '$trecho'}"
}

# aprova NN "rótulo" [extra]
aprova() {
  local nn="$1" rotulo="$2" extra="${3:-}" saida
  if ! saida="$("$CHECK" "$nn" 2>&1)"; then
    conta_falha "$nn $rotulo: check.sh reprovou, mas deveria aprovar"; printf '%s\n' "$saida"; return
  fi
  if [[ "$extra" == "extra" ]] && ! grep -q 'Missão extra: concluída' <<<"$saida"; then
    conta_falha "$nn $rotulo: aprovou, mas não reconheceu a missão extra"; printf '%s\n' "$saida"; return
  fi
  conta_ok "$nn $rotulo: aprova${extra:+ (com missão extra)}"
}

recomeca() { reset.sh "$1" >/dev/null; cd "$(lab_dir "$1")"; }

# ---------------------------------------------------------------------------
passo "Preparação (setup.sh) num perfil em branco"
CURSO_DIR="$FONTE_DIR"
# Use the real Git transport with local bare repositories. Only mock gh api.
mkdir -p "$TESTE_DIR/bin"
export PATH="$TESTE_DIR/bin:$CURSO_DIR/tests:$CURSO_DIR/scripts:$PATH"
cat > "$TESTE_DIR/bin/gh" <<'EOF'
#!/usr/bin/env bash
set -eu
[[ "$1" == api ]] || exit 2
case "$2" in
  user) echo aluna ;;
  repos/aluna/gitcurso/branches/main) git --git-dir=../.remotos/06.git rev-parse -q --verify main ;;
  "repos/aluna/gitcurso/pulls?state=closed&base=main&head=aluna:mais-um-aprendizado")
    git --git-dir=../.remotos/06.git rev-parse -q --verify 'main^2' >/dev/null && git --git-dir=../.remotos/06.git rev-parse main || : ;;
  repos/aluna/receitas-de-pizza/branches/minha-pizza) git --git-dir=../.remotos/16/aluno/pizzas.git rev-parse --verify minha-pizza ;;
  "repos/fsilva-alt/receitas-de-pizza/pulls?state=all&base=main&head=aluna:minha-pizza")
    git --git-dir=../.remotos/16/turma/pizzas.git rev-parse -q --verify refs/propostas/minha-pizza || : ;;
  *) exit 2 ;;
esac
EOF
chmod +x "$TESTE_DIR/bin/gh"
unset GITCOURSE_GITHUB_LOGIN
export GIT_ALLOW_PROTOCOL=file
git config --global url."../.remotos/06.git".insteadOf https://github.com/aluna/gitcurso.git
git config --global url."../.remotos/16/aluno/pizzas.git".insteadOf https://github.com/aluna/receitas-de-pizza.git
git config --global url."../.remotos/16/turma/pizzas.git".insteadOf https://github.com/fsilva-alt/receitas-de-pizza.git

setup.sh 03 >/dev/null && [[ -d "$LABS_DIR/03-branch-de-funcionalidade/.git" && ! -e "$LABS_DIR/02-registrando-mudancas" ]] \
  && conta_ok "setup.sh NN gera só o laboratório pedido" || conta_falha "setup.sh 03 não gerou só o lab 03"
saida="$(setup.sh 2>&1)" && grep -q '14 laboratório(s) gerado(s), 1 mantido(s)' <<<"$saida" \
  && conta_ok "setup.sh gera os laboratórios que faltam" || { conta_falha "setup.sh falhou"; printf '%s\n' "$saida"; exit 1; }
[[ -d "$LABS_DIR/01-meu-primeiro-repositorio" && -d "$LABS_DIR/06-primeiro-push" \
   && -d "$LABS_DIR/15-conflito-com-o-colega" ]] \
  && conta_ok "laboratórios gerados em LABS_DIR" || conta_falha "laboratórios não foram gerados em LABS_DIR"
[[ ! -e "$LABS_DIR/07-seu-primeiro-pull-request" ]] && conta_ok "desafio 07 não tem pasta própria (usa a do 06)" \
  || conta_falha "setup.sh gerou uma pasta para o desafio 07"
[[ -d "$LABS_DIR/16-pizzaria" && ! -e "$LABS_DIR/16-pizzaria/.git" ]] && conta_ok "16 começa vazio" || conta_falha "16 deve começar vazio"
[[ "$(git config --global pull.rebase)" == "false" ]] && conta_ok "setup.sh define pull.rebase=false no GIT_CONFIG_GLOBAL" \
  || conta_falha "setup.sh não definiu pull.rebase"
[[ "$(git config --global core.editor)" == "code --wait" ]] && conta_ok "setup.sh define core.editor" \
  || conta_falha "setup.sh não definiu core.editor"
[[ -z "$(git -C "$LABS_DIR/03-branch-de-funcionalidade" ls-files --eol | grep -v 'i/lf' || true)" ]] \
  && conta_ok "laboratórios versionam com fim de linha LF" || conta_falha "há arquivos com CRLF no índice do lab 03"

source "$CURSO_DIR/scripts/lib.sh"   # LABS_DIR, lab_dir, cores

# ---------------------------------------------------------------------------
passo "Desafio 00 — Configure sua identidade"
reprova 00 vazio "user.name não está configurado"
git config --global user.name "Fulano de Tal"
git config --global user.email fulanodetal@exemplo.pt
reprova 00 "errado (exemplo do enunciado)" "ainda é um exemplo"
git config --global user.name "Seu Nome"
git config --global user.email voce@exemplo.com
reprova 00 "errado (placeholder genérico)" "ainda é um exemplo"
git config --global user.name "Aluna Teste"
git config --global user.email "aluna-sem-arroba"
reprova 00 "errado (e-mail inválido)" "não parece um e-mail"
git config --global user.email "nome aluno@dominio.com"
reprova 00 "errado (espaço no e-mail)" "não parece um e-mail"
git config --global user.email aluna.teste@gmail.com
aprova 00 certo

# ---------------------------------------------------------------------------
passo "Desafio 01 — Meu primeiro repositório"
reprova 01 vazio "ainda não é um repositório"
cd "$(lab_dir 01)"
git init -q
git add bolo-de-cenoura.md
reprova 01 "errado (add sem commit)" "não tem nenhum commit"
git commit -q -m "Adiciona o bolo"
reprova 01 "errado (faltou adicionar arquivos)" "não rastreados"
recomeca 01
git init -q
git add bolo-de-cenoura.md
git status --short | grep -q '^A  bolo'
git add .
git commit -q -m "Cria o livro de receitas"
aprova 01 certo

# ---------------------------------------------------------------------------
passo "Desafio 02 — Registrando mudanças"
reprova 02 vazio "pede pelo menos 4"
cd "$(lab_dir 02)"
for i in 1 2 3; do echo "- linha $i" >> bolo-de-cenoura.md; git commit -q -am "mudança"; done
reprova 02 "errado (mensagens repetidas)" "repetidas"
recomeca 02
echo "- 1 pitada de canela" >> bolo-de-cenoura.md
git commit -q -am "Adiciona canela ao bolo"
echo "- Sirva quente" >> pao-de-queijo.md
reprova 02 "errado (mudança sem commit)" "não commitadas"
git commit -q -am "Adiciona dica de serviço ao pão de queijo"
echo "- Leite condensado de boa qualidade faz diferença" >> brigadeiro.md
git add brigadeiro.md
git diff --staged --quiet && conta_falha "02: diff --staged deveria mostrar algo"
git commit -q -m "Adiciona dica ao brigadeiro"
aprova 02 certo

# ---------------------------------------------------------------------------
passo "Desafio 03 — Branch de funcionalidade"
reprova 03 vazio "sobremesas.md não está na main"
cd "$(lab_dir 03)"
printf '# Sobremesas\n\n- Pudim\n' > sobremesas.md
git add sobremesas.md && git commit -q -m "Cria lista de sobremesas"
printf -- '- Mousse\n' >> sobremesas.md && git commit -q -am "Adiciona mousse à lista"
reprova 03 "errado (commits direto na main)" "feature/sobremesas não existe"
recomeca 03
git switch -q -c feature/sobremesas
printf '# Sobremesas\n\n- Pudim\n' > sobremesas.md
git add sobremesas.md && git commit -q -m "Cria lista de sobremesas"
printf -- '- Mousse\n' >> sobremesas.md && git commit -q -am "Adiciona mousse à lista"
reprova 03 "errado (ficou na branch, sem merge)" "deveria terminar na 'main'"
git switch -q main
[[ ! -f sobremesas.md ]] || conta_falha "03: o arquivo deveria sumir na main antes do merge"
reprova 03 "errado (voltou para main, sem merge)" "sobremesas.md não está na main"
git merge -q feature/sobremesas
aprova 03 certo

# ---------------------------------------------------------------------------
passo "Desafio 04 — Caminhos que divergem"
reprova 04 vazio "Não há merge commit"
cd "$(lab_dir 04)"
git merge -q --no-edit feature/bebidas
reprova 04 "errado (não apagou a branch)" "ainda existe"
recomeca 04
git branch -q -D feature/bebidas
reprova 04 "errado (apagou a branch sem merge)" "bebidas.md não está na main"
recomeca 04
git merge -q --no-edit feature/bebidas
git branch -d -q feature/bebidas
aprova 04 certo
recomeca 04
git merge -q -m "Junta as bebidas ao cardápio" feature/bebidas   # mensagem reescrita na aba MERGE_MSG
git branch -d -q feature/bebidas
aprova 04 "certo (mensagem do merge reescrita)"

# ---------------------------------------------------------------------------
passo "Desafio 05 — Resolva o conflito"
reprova 05 vazio "ainda não foi integrada"
cd "$(lab_dir 05)"
git merge -q ajuste-preco 2>/dev/null && conta_falha "05: o merge deveria ter conflitado"
grep -q '^<<<<<<<' bolo-de-cenoura.md || conta_falha "05: faltam marcadores de conflito"
reprova 05 "errado (merge pendente)" "ainda não foi concluído"
git add bolo-de-cenoura.md                     # commitou com os marcadores
git commit -q --no-edit
reprova 05 "errado (marcadores no commit)" "marcadores de conflito"
recomeca 05
git merge -q ajuste-preco 2>/dev/null || true
git merge --abort
[[ -z "$(git status --porcelain)" ]] || conta_falha "05: --abort deveria limpar a árvore"
reprova 05 "errado (só o --abort)" "ainda não foi integrada"
git merge -q ajuste-preco 2>/dev/null || true
git show ajuste-preco:bolo-de-cenoura.md > bolo-de-cenoura.md   # decide ficar com R$ 48,00
git add bolo-de-cenoura.md
git commit -q --no-edit
aprova 05 certo
printf '\nPreço sugerido: R$ 52,00\n' >> bolo-de-cenoura.md
git commit -qam "Mantém por engano os dois preços"
reprova 05 "errado (dois preços sem marcadores)" "uma única linha"

# ---------------------------------------------------------------------------
passo "Desafios 06 e 07 — com um bare local no papel do GitHub"
cd "$(lab_dir 06)"

reprova 06 vazio "aprendizados.md não está commitado"
reprova 07 "entrou direto antes de publicar" "Conclua o desafio 06"
touch aprendizado.md
git add aprendizado.md && git commit -q -m "Escreve o nome no singular"
reprova 06 "nome no singular" "git mv aprendizado.md aprendizados.md"
git mv aprendizado.md aprendizados.md
git commit -qm "Corrige apenas o nome"
reprova 06 "arquivo vazio" "aprendizados.md está vazio"
recomeca 06
printf '# Aprendizados\n\n- staging area\n- commits pequenos\n- branches\n' > aprendizados.md
git add aprendizados.md && git commit -q -m "Adiciona meus aprendizados do curso"
reprova 06 "errado (commit, sem remoto)" "não tem um remoto chamado origin"
git init -q --bare -b main ../.remotos/06.git
git remote add origin https://github.com/aluna/gitcurso.git
reprova 06 "errado (remoto ligado, sem push)" "ainda não tem a branch main"
git push -q origin main                        # esqueceu o -u
reprova 06 "errado (push sem -u)" "sem upstream"
git push -q -u origin main
aprova 06 certo
git remote set-url origin ../.remotos/indisponivel.git
reprova 06 "sem rede com origin/main em cache" "Não consegui confirmar"
git remote set-url origin https://github.com/aluna/gitcurso.git

reprova 07 vazio "esperava pelo menos 2"
git switch -q -c mais-um-aprendizado
echo "- pull requests" >> aprendizados.md
git commit -q -am "Adiciona um quarto aprendizado"
git push -q -u origin mais-um-aprendizado 2>/dev/null
git switch -q main
reprova 07 "errado (PR ainda não foi feito o merge)" "ainda não foram integradas"
proposta.sh 07 revisar > "$LABS_DIR/previa"
grep -q '^+- pull requests' "$LABS_DIR/previa" && conta_ok "prévia do diff do 07" || conta_falha "prévia 07"
read -r base ponta < "$LABS_DIR/previa"
proposta.sh 07 integrar "$base" "$base" 2>/dev/null && conta_falha "aceitou revisão antiga" || conta_ok "recusa revisão desatualizada"
proposta.sh 07 integrar "$base" "$ponta"
reprova 07 "errado (merge na web, sem pull local)" "está diferente da origin/main"
git pull -q
reprova 07 "errado (não apagou a branch local)" "apague-as"
git branch -d -q mais-um-aprendizado
aprova 07 certo

# ---------------------------------------------------------------------------
passo "Desafio 08 — Commit cirúrgico"
reprova 08 vazio "esperava um para cada arquivo"
cd "$(lab_dir 08)"
git commit -q -am "Ajusta receitas"
reprova 08 "errado (um commit com os dois arquivos)" "toca 2 arquivos"
recomeca 08
git add bolo-de-cenoura.md
git commit -q -m "Corrige instrução de mistura do bolo"
git add brigadeiro.md
git commit -q -m "Adiciona pitada de sal ao brigadeiro"
aprova 08 certo
# Missão extra: duas mudanças no mesmo arquivo em commits separados
# (git add -p é interativo; simulamos o resultado final)
sed -i 's/^# Pão de queijo$/# Pão de queijo mineiro/' pao-de-queijo.md
git commit -q -am "Especifica a origem do pão de queijo"
echo "5. Sirva ainda quente." >> pao-de-queijo.md
git commit -q -am "Adiciona passo final ao pão de queijo"
aprova 08 "certo + extra" extra

# ---------------------------------------------------------------------------
passo "Desafio 09 — Ignorando o que não importa"
reprova 09 vazio ".gitignore ainda não foi commitado"
cd "$(lab_dir 09)"
printf '*.log\nbuild/\n' > .gitignore
git add .gitignore && git commit -q -m "Ignora logs e build"
reprova 09 "errado (esqueceu o .env)" "O arquivo .env não está sendo ignorado"
printf '*.log\nbuild/\n.env\n' > .gitignore
reprova 09 "errado (.gitignore alterado sem commit)" "não commitadas"
git commit -q -am "Ignora também o .env"
for p in debug.log build/livro.html .env; do git check-ignore -q "$p"; done
aprova 09 certo
git rm -q --cached antigo.log
git commit -q -m "Para de rastrear antigo.log"
[[ -f antigo.log ]] || conta_falha "09: rm --cached apagou o arquivo do disco"
aprova 09 "certo + extra" extra

# ---------------------------------------------------------------------------
passo "Desafio 10 — Detetive do histórico"
reprova 10 vazio "resposta 1 está em branco"
cd "$(lab_dir 10)"
hash_pao="$(git log --format=%h --diff-filter=A -- pao-caseiro.md)"
[[ "$(git log --format=%an -S'45,00' -- bolo-de-cenoura.md)" == "Carla Mendes" ]] \
  || conta_falha "10: o histórico gerado não tem Carla mudando o preço"

# responder R1 R2 R3  — preenche as três linhas "R:"
responder() {
  awk -v r1="$1" -v r2="$2" -v r3="$3" '
    /^R:/ { n++; print "R: " (n==1 ? r1 : n==2 ? r2 : r3); next } { print }' \
    respostas.txt > respostas.tmp && mv respostas.tmp respostas.txt
}
responder "Bruno Lima" "$hash_pao" "12"
reprova 10 "errado (autor errado)" "resposta 1"
git checkout -q respostas.txt
responder "Carla Mendes" "abc1234" "12"
reprova 10 "errado (hash errado)" "resposta 2"
git checkout -q respostas.txt
responder "Carla Mendes" "$hash_pao" "8"
reprova 10 "errado (porções erradas)" "resposta 3"
git checkout -q respostas.txt
responder "Carla Mendes" "$hash_pao" ""
reprova 10 "errado (uma resposta em branco)" "resposta 3 está em branco"
git checkout -q respostas.txt
responder "carla" "${hash_pao:0:7}" "12 porções"
aprova 10 "certo (variações aceitas)"
git checkout -q respostas.txt
responder "Carla Mendes" "$hash_pao" "12"
aprova 10 certo

# ---------------------------------------------------------------------------
passo "Desafio 11 — Desfazendo antes do commit"
reprova 11 vazio "git restore bolo-de-cenoura.md"
cd "$(lab_dir 11)"
git restore bolo-de-cenoura.md
reprova 11 "errado (staging ainda com o arquivo)" "staging area"
git commit -q -m "Adiciona notas"
reprova 11 "errado (commitou o arquivo errado)" "sem commit nenhum"
recomeca 11
git restore bolo-de-cenoura.md
git restore --staged notas-pessoais.md
aprova 11 certo
recomeca 11
reprova 11 "reset.sh devolve o estado inicial" "git restore bolo-de-cenoura.md"

# ---------------------------------------------------------------------------
passo "Desafio 12 — Desfazendo depois do commit"
reprova 12 vazio "pudin"
cd "$(lab_dir 12)"
bug="$(git log --format=%H --grep='Ajusta ingredientes do brigadeiro')"
git revert --no-edit "$bug" >/dev/null
git commit -q --amend -m "Adiciona receita de pudim"
reprova 12 "errado (revert antes do amend)" "erro de digitação"
recomeca 12
git commit -q --amend -m "Adiciona receita de pudim"
reprova 12 "errado (só o amend)" "ainda leva sal"
git reset -q --hard "$bug~1"
reprova 12 "errado (reset apagou o commit do bug)" "sumiu do histórico"
recomeca 12
git commit -q --amend -m "Adiciona receita de pudim"
bug="$(git log --format=%H --grep='Ajusta ingredientes do brigadeiro')"
git revert --no-edit "$bug" >/dev/null
aprova 12 certo
recomeca 12
git commit -q --amend -m "Adiciona receita de pudim"
bug="$(git log --format=%H --grep='Ajusta ingredientes do brigadeiro')"
git revert --no-edit "$bug" >/dev/null
git commit -q --amend -m "Devolve a manteiga ao brigadeiro"   # mensagem reescrita na aba do revert
aprova 12 "certo (mensagem do revert reescrita)"

# ---------------------------------------------------------------------------
passo "Desafio 13 — Guardando para depois"
reprova 13 vazio "1800 graus"
cd "$(lab_dir 13)"
git switch -q main 2>/dev/null && conta_falha "13: o switch deveria ter sido bloqueado pelo Git"
git stash -q
git switch -q main
sed -i 's/1800 graus/180 graus/' bolo-de-cenoura.md
git commit -q -am "Corrige temperatura do forno"
reprova 13 "errado (esqueceu o stash na gaveta)" "guardado no stash"
git switch -q feature/sopas
git stash pop -q
aprova 13 certo
recomeca 13
git commit -q -am "Sopa pela metade"          # commitou em vez de guardar
git switch -q main
sed -i 's/1800 graus/180 graus/' bolo-de-cenoura.md
git commit -q -am "Corrige temperatura do forno"
reprova 13 "errado (terminou na main)" "deveria terminar na 'feature/sopas'"

# ---------------------------------------------------------------------------
passo "Desafio 14 — O colega invisível"
reprova 14 vazio "colega.sh 14"
cd "$(lab_dir 14)"
echo "- Quinta: mousse de maracujá" >> cardapio.md
git commit -q -am "Adiciona a quinta ao cardápio"
reprova 14 "errado (commit local, sem colega nem push)" "colega.sh 14"
colega.sh 14 >/dev/null
colega.sh 14 | grep -q 'já publicou' && conta_ok "14 colega.sh é idempotente" \
  || conta_falha "14 colega.sh publicou duas vezes"
git push -q 2>/dev/null && conta_falha "14: o push deveria ter sido rejeitado"
reprova 14 "errado (push rejeitado, sem pull)" "1 à frente e 1 atrás"
git pull -q --no-edit                          # pull.rebase=false vindo do setup.sh
reprova 14 "errado (pull sem push)" "à frente"
git push -q
aprova 14 certo

# ---------------------------------------------------------------------------
passo "Desafio 15 — Conflito com o colega"
reprova 15 vazio "colega.sh 15"
cd "$(lab_dir 15)"
sed -i 's/R\$ 40,00/R$ 50,00/' bolo-de-cenoura.md
git commit -q -am "Atualiza preço do bolo para R\$ 50,00"
colega.sh 15 >/dev/null
git fetch -q
[[ "$(git log --oneline main..origin/main | wc -l)" == "1" ]] || conta_falha "15: main..origin/main deveria ter 1 commit"
git pull -q 2>/dev/null && conta_falha "15: o pull deveria ter conflitado"
git add bolo-de-cenoura.md && git commit -q --no-edit      # marcadores commitados
reprova 15 "errado (marcadores no commit)" "marcadores de conflito"
git show main~1:bolo-de-cenoura.md > bolo-de-cenoura.md    # conserta, fica com R$ 50,00
git commit -q -am "Remove marcadores"
reprova 15 "errado (resolvido, sem push)" "à frente"
git push -q
aprova 15 "certo (resolvido em dois commits)"
recomeca 15
sed -i 's/R\$ 40,00/R$ 50,00/' bolo-de-cenoura.md
git commit -q -am "Atualiza preço do bolo para R\$ 50,00"
colega.sh 15 >/dev/null
git pull -q 2>/dev/null || true
git show main:bolo-de-cenoura.md > bolo-de-cenoura.md
git add bolo-de-cenoura.md && git commit -q --no-edit
git push -q
aprova 15 certo

# ---------------------------------------------------------------------------
passo "Utilitários"
cd "$(lab_dir 15)"
check.sh >/dev/null && conta_ok "check.sh sem argumento detecta o desafio pela pasta" \
  || conta_falha "check.sh sem argumento não detectou o desafio"
cd "$CURSO_DIR"
setup.sh | grep -q '0 laboratório(s) gerado(s), 15 mantido(s)' && conta_ok "setup.sh é idempotente" \
  || conta_falha "setup.sh regenerou labs existentes"
check.sh 15 >/dev/null && conta_ok "setup.sh não apagou o trabalho" || conta_falha "setup.sh apagou o trabalho"
check.sh 99 >/dev/null 2>&1 && conta_falha "check.sh 99 deveria falhar" || conta_ok "check.sh rejeita número inválido"
colega.sh 05 >/dev/null 2>&1 && conta_falha "colega.sh 05 deveria falhar" || conta_ok "colega.sh só aceita 14 e 15"
if saida="$(reset.sh 07 2>&1)"; then
  conta_falha "reset.sh 07 deveria falhar: o desafio 07 usa a pasta do 06"
elif grep -q 'reset.sh 06' <<<"$saida"; then
  conta_ok "reset.sh 07 recusa e aponta para reset.sh 06"
else
  conta_falha "reset.sh 07 falhou sem apontar para reset.sh 06"
fi
check.sh 07 >/dev/null && conta_ok "reset.sh 07 recusado não apagou a pasta do 06" \
  || conta_falha "reset.sh 07 mexeu na pasta do desafio 06"

check.sh --json 15 | grep -q '"ok":true' && conta_ok "check.sh --json informa a aprovação em JSON" \
  || conta_falha "check.sh --json não informou ok=true"
recomeca 03
saida="$(check.sh --json 03 || true)"
grep -q '"ok":false' <<<"$saida" && grep -q '"dica":"git switch -c feature/sobremesas"' <<<"$saida" \
  && conta_ok "check.sh --json traz cada problema com a sua dica" \
  || { conta_falha "check.sh --json não trouxe problema e dica"; printf '%s\n' "$saida"; }
( cd "$(lab_dir 11)" && sleep 4 ) &
sleep 1
reset.sh 11 >/dev/null 2>&1 && [[ -f "$(lab_dir 11)/notas-pessoais.md" ]] \
  && conta_ok "reset.sh funciona com um terminal aberto dentro da pasta (Windows)" \
  || conta_falha "reset.sh falhou com um processo usando a pasta"
wait

# ---------------------------------------------------------------------------
passo "Desafio 16 — fork e proposta locais"
cd "$(lab_dir 16)"
reprova 16 vazio "Falta clonar"
mkdir -p ../.remotos/16/turma
(
  git init -q -b main ../.remotos/16/modelo
  cd ../.remotos/16/modelo
  echo "# Pizza de muçarela" > mucarela.md
  git add mucarela.md && git commit -qm "Receita inicial"
  git clone -q --bare . ../turma/pizzas.git
)
proposta.sh 16 fork
proposta.sh 16 fork
setup.sh 16 >/dev/null
git clone -q https://github.com/aluna/receitas-de-pizza.git .
[[ "$(git remote get-url origin)" -ef ../.remotos/16/aluno/pizzas.git ]] && conta_ok "clone aponta para o fork" || conta_falha "endereço do fork após clone"
fork_real="$(git config --get remote.origin.url)"
git remote set-url origin ../.remotos/16/turma/pizzas.git
reprova 16 "errado (clonou o projeto original)" "projeto original"
git remote set-url origin "$fork_real"
reprova 16 "errado (sem upstream)" "Falta o remoto upstream"
git remote add upstream https://github.com/fsilva-alt/receitas-de-pizza.git
git fetch -q upstream
reprova 16 "errado (sem a branch)" "minha-pizza não existe"
git switch -q -c minha-pizza
echo '# Pizza' > outra.md
git add outra.md && git commit -qm "Erra o nome"
reprova 16 "nome errado" "pizza.md"
git mv outra.md pizza.md
git commit -q -m "Adiciona minha receita de pizza"
reprova 16 "errado (commit sem push)" "sem upstream"
proposta.sh 16 revisar 2>/dev/null && conta_falha "revisou sem push" || conta_ok "recusa revisão sem push"
git push -q -u origin minha-pizza 2>/dev/null
reprova 16 "sem proposta" "ainda não recebeu"
proposta.sh 16 revisar > "$LABS_DIR/previa"
read -r base ponta < "$LABS_DIR/previa"
proposta.sh 16 enviar "$base" "$ponta"
aprova 16 certo
[[ "$(git --git-dir=../.remotos/16/turma/pizzas.git rev-parse main)" == "$base" ]] && conta_ok "a proposta não muda a main" || conta_falha "main alterada"
echo 'Molho' >> pizza.md
git commit -qam "Mais um ingrediente"
git push -q 2>/dev/null
reprova 16 "proposta desatualizada" "ainda não recebeu"
git --git-dir=../.remotos/16/aluno/pizzas.git branch -D minha-pizza >/dev/null
reprova 16 "branch removida do fork" "Não consegui confirmar a branch"
recomeca 16
reprova 16 "recomeço" "Falta clonar"
recomeca 06
[[ -f ../.remotos/06.git/refs/heads/main ]] && conta_ok "recomeçar 06 preserva o remoto" || conta_falha "remoto de 06 alterado"

# ---------------------------------------------------------------------------
passo "Resultado"
if (( FALHOU == 0 )); then
  ok "$OKS/$TOTAL verificações passaram."
else
  erro "$OKS/$TOTAL verificações passaram."
  exit 1
fi
