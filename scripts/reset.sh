#!/usr/bin/env bash
# Recria o desafio NN no estado inicial, sem mexer nos demais.
# ATENÇÃO: apaga tudo o que você fez naquele desafio. O botão "Recomeçar" do
# GitCourse guarda uma cópia de segurança antes de chamar este script.
#
# Uso:
#   reset.sh 12          # recria o desafio 12
#   reset.sh             # dentro da pasta de um laboratório, detecta o desafio

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
source "$SCRIPTS_DIR/labs.sh"

nn="$(resolver_lab "${1:-}")" || exit 2
n=$((10#$nn))

if (( n == 0 )); then
  erro "O desafio 00 é só configuração do Git; não há o que recriar."
  info "Para refazer, rode de novo os comandos git config --global do enunciado."
  exit 2
fi
pasta_nn="$(lab_pasta "$nn")"
if [[ "$pasta_nn" != "$nn" ]]; then
  erro "O desafio $nn acontece na pasta do desafio $pasta_nn. Para recomeçar os dois: reset.sh $pasta_nn"
  exit 2
fi

dir="$(lab_dir "$nn")"
info "Recriando o desafio $nn em $dir ..."
gerar_lab "$nn"
ok "Desafio $nn de volta ao estado inicial."
