#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 -m unittest -v
python3 pid.py > "$tmp/python"
go run go/main.go > "$tmp/go"
rustc rust/main.rs -o "$tmp/rust-bin"
"$tmp/rust-bin" > "$tmp/rust"
cc -std=c99 -Wall -Wextra -Werror c/main.c -o "$tmp/c-bin" -lm
"$tmp/c-bin" > "$tmp/c"
c++ -std=c++20 -Wall -Wextra -Werror -pedantic cpp/main.cpp -o "$tmp/cpp-bin"
"$tmp/cpp-bin" > "$tmp/cpp"
for lang in go rust c cpp; do diff -u "$tmp/python" "$tmp/$lang"; done
cat "$tmp/python"
