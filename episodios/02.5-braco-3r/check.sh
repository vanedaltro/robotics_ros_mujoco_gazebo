#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
"${CC:-cc}" -std=c11 -Wall -Wextra -Werror braco_3r.c -lm -o "$tmp/C"
"${CXX:-c++}" -std=c++20 -Wall -Wextra -Werror braco_3r.cpp -o "$tmp/C++"
"${GO:-go}" build -o "$tmp/Go" braco_3r.go
"${RUSTC:-rustc}" --edition=2021 -D warnings braco_3r.rs -o "$tmp/Rust"
"${PYTHON:-python3}" conferir.py "$@" "$tmp/C" "$tmp/C++" "$tmp/Go" "$tmp/Rust"
