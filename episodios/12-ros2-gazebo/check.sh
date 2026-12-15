#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
PY=${PYTHON:-python3}
GO=${GO:-go}
RUST=${RUSTC:-rustc}
"$PY" -m unittest -v
"$PY" -m py_compile ros_node.py
"$PY" control.py < fixture.csv > "$T/py.out"
"$GO" run go/main.go < fixture.csv > "$T/go.out"
"$RUST" --edition=2021 -O rust/main.rs -o "$T/rust"
"$T/rust" < fixture.csv > "$T/rs.out"
"${CC:-cc}" -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o "$T/c-bin"
"${CXX:-c++}" -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$T/cpp-bin"
"$T/c-bin" < fixture.csv > "$T/c.out"
"$T/cpp-bin" < fixture.csv > "$T/cpp.out"
for out in py go rs c cpp; do diff -u expected.csv "$T/$out.out"; done
if [ "${PORTABLE_ONLY:-0}" != 1 ]; then "$PY" lab_mujoco.py --csv "$T/traco.csv"; fi
echo 'Python, Go, Rust, C e C++: 10 linhas verificadas no replay.'
