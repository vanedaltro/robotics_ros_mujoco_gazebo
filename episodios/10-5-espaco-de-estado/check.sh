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
if [ "${PORTABLE_ONLY:-0}" != 1 ]; then "$PYTHON" lab_mujoco.py; fi
if [ "${PORTABLE_ONLY:-0}" != 1 ]; then "$PYTHON" lab_gymnasium.py; fi
"$GO" run go/main.go > "$build/go"
"$RUSTC" --edition=2021 rust/main.rs -o "$build/rust"
"$build/rust" > "$build/rust.txt"
head -n 1 "$build/python" > "$build/reference"
diff -u "$build/reference" "$build/go"
diff -u "$build/reference" "$build/rust.txt"
"${CC:-cc}" -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o "$build/c-bin"
"${CXX:-c++}" -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$build/cpp-bin"
"$build/c-bin" > "$build/c.out"
"$build/cpp-bin" > "$build/cpp.out"
diff -u "$build/reference" "$build/c.out"
diff -u "$build/reference" "$build/cpp.out"
echo 'Python, Go, Rust, C e C++: mesma saída para o fixture.'
