#!/usr/bin/env bash
# Execute a partir de qualquer diretório. O ambiente Python ativo é respeitado.
set -euo pipefail
cd "$(dirname "$0")/.."
export PYTHON="${PYTHON:-python3}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

for d in episodios/*/; do
  echo "=== ${d%/} ==="
  (
    cd "$d"
    if [[ -f check.sh ]]; then
      bash check.sh
      exit
    fi

    rs=rust/main.rs
    case "$d" in
      */01-*) "$PYTHON" python/arm.py; rs=rust/src/main.rs ;;
      */02-*) "$PYTHON" matrizes.py; "$PYTHON" matrizes_numpy.py ;;
      */08-5-*) "$PYTHON" kalman.py ;;
      *) "$PYTHON" testar.py ;;
    esac
    if [[ "$d" == */01-* ]]; then go run go/main.go poses.csv; else go run go/main.go; fi
    rustc --edition=2021 "$rs" -o "$tmp/robo-rust"
    "$tmp/robo-rust"
    "${CC:-cc}" -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o "$tmp/robo-c"
    "${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$tmp/robo-cpp"
    "$tmp/robo-c"
    "$tmp/robo-cpp"
  )
done
echo "Verificações concluídas nas cinco linguagens."
