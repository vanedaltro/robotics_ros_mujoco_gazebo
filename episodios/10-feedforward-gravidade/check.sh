#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 -m unittest -v
python3 feedforward.py > "$tmp/python"
go run go/main.go > "$tmp/go"
"${RUSTC:-rustc}" rust/main.rs -o "$tmp/rust-bin"
"$tmp/rust-bin" > "$tmp/rust"
"${CC:-cc}" -std=c11 -Wall -Wextra -Werror -pedantic c/main.c -lm -o "$tmp/c-bin"
"$tmp/c-bin" > "$tmp/c"
"${CXX:-c++}" -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$tmp/cpp-bin"
"$tmp/cpp-bin" > "$tmp/cpp"
for lang in go rust c cpp; do diff -u "$tmp/python" "$tmp/$lang"; done
cat "$tmp/python"
