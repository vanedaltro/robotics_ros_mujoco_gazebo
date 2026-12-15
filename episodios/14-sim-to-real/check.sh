#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 -m unittest -v test_sim.py
python3 sim.py --csv > "$tmp/python.csv"
cc -std=c11 -O2 -Wall -Wextra -Werror replay.c -lm -o "$tmp/replay_c"
"$tmp/replay_c" fixture.csv > "$tmp/c.csv"
go run go/main.go fixture.csv > "$tmp/go.csv"
rustc --edition=2021 -O rust/main.rs -o "$tmp/replay_rust"
"$tmp/replay_rust" fixture.csv > "$tmp/rust.csv"
python3 validar_csv.py "$tmp/python.csv" "$tmp/c.csv" "$tmp/go.csv" "$tmp/rust.csv"
