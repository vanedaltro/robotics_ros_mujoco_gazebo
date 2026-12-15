#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 -m unittest -v
python3 feedforward.py > "$tmp/python"
go run go/main.go > "$tmp/go"
rustc rust/main.rs -o "$tmp/rust-bin"
"$tmp/rust-bin" > "$tmp/rust"
cc -std=c99 -Wall -Wextra -Werror c/main.c -lm -o "$tmp/c-bin"
"$tmp/c-bin" > "$tmp/c"
for lang in go rust c; do diff -u "$tmp/python" "$tmp/$lang"; done
cat "$tmp/python"
