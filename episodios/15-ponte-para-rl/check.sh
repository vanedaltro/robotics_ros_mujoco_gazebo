#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
"${PYTHON:-python}" -m unittest -v
go build -o "$build/go" portavel/main.go
rustc -D warnings portavel/main.rs -o "$build/rust"
cc -std=c11 -Wall -Wextra -Werror portavel/main.c -lm -o "$build/c"
c++ -std=c++17 -Wall -Wextra -Werror -pedantic portavel/main.cpp -o "$build/cpp"
"${PYTHON:-python}" replay.py "$build/go" "$build/rust" "$build/c" "$build/cpp"
