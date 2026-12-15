#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 -m unittest -v test_replay.py
python3 replay.py > "$tmp/python.csv"
cc -std=c11 -O2 -Wall -Wextra -Werror replay.c -lm -o "$tmp/replay_c"
"$tmp/replay_c" > "$tmp/c.csv"
go run go/main.go > "$tmp/go.csv"
rustc --edition=2021 -O rust/main.rs -o "$tmp/replay_rust"
"$tmp/replay_rust" > "$tmp/rust.csv"
for lang in c go rust; do
    diff -u "$tmp/python.csv" "$tmp/$lang.csv"
done
diff -u traco.csv "$tmp/python.csv"
echo "Python, C, Go e Rust: 43 linhas idênticas"
