#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
PYTHON=${PYTHON:-python3}
GO=${GO:-go}
RUSTC=${RUSTC:-rustc}
build=$(mktemp -d)
trap 'rm -rf "$build"' EXIT
"$PYTHON" -m unittest -v
"$PYTHON" lab.py | tee "$build/python"
"$PYTHON" lab_mujoco.py
"$PYTHON" lab_gymnasium.py
"$GO" run go/main.go > "$build/go"
"$RUSTC" --edition=2021 rust/main.rs -o "$build/rust"
"$build/rust" > "$build/rust.txt"
head -n 1 "$build/python" > "$build/reference"
diff -u "$build/reference" "$build/go"
diff -u "$build/reference" "$build/rust.txt"
echo 'Python, Go e Rust: mesma saída para o fixture.'
