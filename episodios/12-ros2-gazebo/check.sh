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
for out in py go rs; do diff -u expected.csv "$T/$out.out"; done
"$PY" lab_mujoco.py --csv "$T/traco.csv"
echo 'Python, Go e Rust: 10 linhas verificadas no replay.'
