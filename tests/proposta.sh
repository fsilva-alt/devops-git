#!/usr/bin/env bash
# Simula as respostas do servidor apenas nos testes locais.
source "$(dirname "${BASH_SOURCE[0]}")/../scripts/lib.sh"
export GIT_ALLOW_PROTOCOL=file

parar() { printf '%s\n' "$1" >&2; exit 1; }
nn="${1:-}"
acao="${2:-}"
case "$nn" in
  07)
    destino="$(lab_remoto 06)"
    origem="$destino"
    branch=mais-um-aprendizado
    ;;
  16)
    destino="$REMOTOS_DIR/16/turma/pizzas.git"
    origem="$REMOTOS_DIR/16/aluno/pizzas.git"
    branch=minha-pizza
    if [[ "$acao" == fork ]]; then
      if [[ ! -f "$origem/HEAD" ]]; then
        g clone --bare -q "$destino" "$origem"
      fi
      printf 'Seu fork está pronto. Agora clone a cópia que está em aluno/pizzas.git.\n'
      exit 0
    fi
    ;;
  *) exit 2 ;;
esac
cd "$(lab_dir "$(lab_pasta "$nn")")"
[[ -d .git ]] || parar "Clone seu fork antes de abrir a proposta."
remoto() { g --git-dir="$destino" "$@"; }
base="$(remoto rev-parse --verify -q refs/heads/main)" || parar "Publique a main no desafio 06."
ponta="$(g --git-dir="$origem" rev-parse --verify -q "refs/heads/$branch" 2>/dev/null)" ||
  parar "Publique a branch com git push -u origin $branch."
[[ "$(g rev-parse --verify -q "refs/heads/$branch")" == "$ponta" ]] ||
  parar "A versão publicada ficou diferente da sua. Confira git status e faça o push antes de revisar."
if remoto merge-base --is-ancestor "$ponta" "$base" 2>/dev/null; then
  parar "A main já inclui essa mudança. Volte à main local e rode git pull."
fi
g merge-base --is-ancestor "$base" "$ponta" || parar "A main mudou. Atualize a branch e revise novamente."
if g diff --quiet "$base" "$ponta"; then parar "A proposta está vazia. Edite o arquivo, faça commit e publique."; fi
if [[ "$acao" == revisar ]]; then
  printf '%s %s\n' "$base" "$ponta"
  g diff --no-ext-diff --no-color --no-textconv "$base" "$ponta"
  exit 0
fi
[[ "${3:-}" == "$base" && "${4:-}" == "$ponta" ]] || parar "A proposta mudou. Clique em Revisar mudanças de novo."
case "$nn:$acao" in
  07:integrar)
    # Como a base é ancestral, a árvore resultante é exatamente a que foi revisada.
    merge="$(remoto -c user.name="$CHEF_NOME" -c user.email="$CHEF_EMAIL" commit-tree "$ponta^{tree}" -p "$base" -p "$ponta" -m "Integra a proposta sobre aprendizados")"
    remoto update-ref refs/heads/main "$merge" "$base"
    printf 'Proposta aceita. A main do remoto mudou. Agora atualize a sua.\n'
    ;;
  16:enviar)
    remoto fetch -q "$origem" "+$ponta:refs/propostas/minha-pizza"
    printf 'A turma recebeu sua proposta neste computador. A main do projeto continua intacta.\n'
    ;;
  *) exit 2 ;;
esac
