#!/usr/bin/env bash
# Verifica se o desafio NN foi concluído e, se não, dá dicas.
#
# Uso:
#   check.sh 05          # verifica o desafio 5
#   check.sh             # dentro da pasta de um laboratório, detecta o desafio
#   check.sh --json 05   # mesmo resultado em JSON (usado pelo botão Verificar do GitCourse)
#
# Sai com código 0 quando o desafio está concluído e 1 quando ainda não.

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
source "$SCRIPTS_DIR/checks.sh"

JSON=0
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    *) ARGS+=("$arg") ;;
  esac
done

# No modo JSON, as mensagens informativas vão para o resultado em vez da tela.
MENSAGENS=()
if (( JSON )); then
  info()  { MENSAGENS+=("$*"); }
  aviso() { MENSAGENS+=("⚠️ $*"); }
fi

nn="$(resolver_lab "${ARGS[0]:-}")" || exit 2
n=$((10#$nn))

if (( n == 0 )); then
  :   # não depende de pasta
else
  pasta_nn="$(lab_pasta "$nn")"    # o desafio 07 continua na pasta do 06
  dir="$(lab_dir "$pasta_nn")"
  if [[ ! -d "$dir" ]]; then
    if (( n == 16 )); then
      falhar "A pasta $(basename "$dir") ainda não existe." \
        "Ela é criada pelo git clone do seu fork (passo 2 do desafio)."
    else
      falhar "A pasta do desafio $pasta_nn não existe ($dir)." "Gere com: setup.sh $pasta_nn   (ou reset.sh $pasta_nn)"
    fi
    if (( JSON )); then relatorio_json "$nn"; else relatorio "$nn"; fi
    exit $?
  fi
  cd "$dir"
fi

"verificar_$nn"
if (( JSON )); then relatorio_json "$nn"; else relatorio "$nn"; fi
