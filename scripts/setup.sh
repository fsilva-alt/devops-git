#!/usr/bin/env bash
# Prepara o ambiente do curso: configura o Git com valores seguros para a aula
# e gera os laboratórios em $LABS_DIR, a pasta de exercícios desta versão.
#
# Uso:
#   setup.sh              # gera todos os laboratórios que ainda não existem (idempotente)
#   setup.sh 03 05        # gera só os laboratórios 03 e 05, se ainda não existirem
#   setup.sh --config     # só a configuração do Git, sem laboratórios
#   setup.sh --force      # apaga e regenera todos os laboratórios
#
# O GitCourse roda "setup.sh NN" ao abrir um desafio pela primeira vez.

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
source "$SCRIPTS_DIR/labs.sh"

FORCE=0
SO_CONFIG=0
PEDIDOS=()
for arg in "$@"; do
  case "$arg" in
    --force)  FORCE=1 ;;
    --config) SO_CONFIG=1 ;;
    *)
      nn="$(normalizar_num "$arg")" || { erro "Número de desafio inválido: '$arg'."; exit 2; }
      PEDIDOS+=("$nn")
      ;;
  esac
done

# --- Configuração "global" do Git (só o que ainda não estiver definido) ---------
# No GitCourse, --global grava no arquivo indicado por GIT_CONFIG_GLOBAL, que fica no
# perfil do curso: a configuração do Git do computador não é alterada.
# A identidade (user.name / user.email) fica de propósito para o Desafio 0.
definir_padrao() {
  if [[ -z "$(git config --global --get "$1" || true)" ]]; then
    git config --global "$1" "$2"
    info "git config --global $1 \"$2\""
  fi
}
definir_padrao init.defaultBranch main
definir_padrao core.editor "code --wait"
definir_padrao pull.rebase false        # git pull faz merge, como ensinado na aula
definir_padrao merge.conflictstyle merge

(( SO_CONFIG )) && exit 0

# --- Laboratórios --------------------------------------------------------------
mkdir -p "$LABS_DIR"
info "Laboratórios em: $LABS_DIR"

if (( ${#PEDIDOS[@]} == 0 )); then
  for n in $(seq 1 "$ULTIMO_GERADO"); do PEDIDOS+=("$(printf '%02d' "$n")"); done
fi

gerados=0; mantidos=0
for nn in "${PEDIDOS[@]}"; do
  n=$((10#$nn))
  (( n >= 1 && n <= ULTIMO_GERADO )) || continue    # 00 não tem pasta
  [[ "$(lab_pasta "$nn")" == "$nn" ]] || continue   # o 07 acontece na pasta do 06
  dir="$(lab_dir "$nn")"
  # O 16 fica vazio até o clone. Reabrir o desafio deve preservar o fork.
  if [[ -d "$dir" && $FORCE -eq 0 && ( "$nn" == 16 || -n "$(ls -A "$dir" 2>/dev/null)" ) ]]; then
    mantidos=$((mantidos + 1))
    continue
  fi
  gerar_lab "$nn"
  gerados=$((gerados + 1))
done

ok "Pronto: $gerados laboratório(s) gerado(s), $mantidos mantido(s)."
if (( mantidos > 0 )); then
  info "Para recomeçar um desafio específico: reset.sh NN"
fi
